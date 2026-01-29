import type { APIContext } from 'astro';
import { google, lucia, generateUserId } from '../../../../lib/auth';
import { db, users, oauthAccounts } from '../../../../db';
import { eq, and } from 'drizzle-orm';
import { decodeIdToken } from 'arctic';

interface GoogleIdToken {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture: string;
}

export async function GET(context: APIContext): Promise<Response> {
  if (!google) {
    return new Response('Google OAuth not configured', { status: 503 });
  }

  const code = context.url.searchParams.get('code');
  const state = context.url.searchParams.get('state');
  const storedState = context.cookies.get('google_oauth_state')?.value ?? null;
  const codeVerifier = context.cookies.get('google_code_verifier')?.value ?? null;

  if (!code || !state || !storedState || state !== storedState || !codeVerifier) {
    return new Response('Invalid OAuth state', { status: 400 });
  }

  try {
    const tokens = await google.validateAuthorizationCode(code, codeVerifier);
    const idToken = tokens.idToken();
    const googleUser = decodeIdToken(idToken) as GoogleIdToken;

    // Check if OAuth account exists
    const existingAccount = await db.query.oauthAccounts.findFirst({
      where: and(
        eq(oauthAccounts.provider, 'google'),
        eq(oauthAccounts.providerUserId, googleUser.sub)
      ),
    });

    let userId: string;

    if (existingAccount) {
      userId = existingAccount.userId;
    } else {
      // Check if user with same email exists
      let existingUser = googleUser.email
        ? await db.query.users.findFirst({
            where: eq(users.email, googleUser.email),
          })
        : null;

      if (existingUser) {
        userId = existingUser.id;
      } else {
        userId = generateUserId();
        await db.insert(users).values({
          id: userId,
          email: googleUser.email,
          name: googleUser.name,
          avatarUrl: googleUser.picture,
        });
      }

      await db.insert(oauthAccounts).values({
        id: generateUserId(),
        userId: userId,
        provider: 'google',
        providerUserId: googleUser.sub,
        accessToken: tokens.accessToken(),
      });
    }

    const session = await lucia.createSession(userId, {});
    const sessionCookie = lucia.createSessionCookie(session.id);

    context.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    context.cookies.delete('google_oauth_state', { path: '/' });
    context.cookies.delete('google_code_verifier', { path: '/' });

    return context.redirect('/');
  } catch (error) {
    console.error('Google OAuth error:', error);
    return new Response('OAuth authentication failed', { status: 500 });
  }
}
