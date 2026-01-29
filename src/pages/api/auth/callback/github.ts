import type { APIContext } from 'astro';
import { github, lucia, generateUserId } from '../../../../lib/auth';
import { db, users, oauthAccounts } from '../../../../db';
import { eq, and } from 'drizzle-orm';

interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
}

interface GitHubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
}

export async function GET(context: APIContext): Promise<Response> {
  if (!github) {
    return new Response('GitHub OAuth not configured', { status: 503 });
  }

  const code = context.url.searchParams.get('code');
  const state = context.url.searchParams.get('state');
  const storedState = context.cookies.get('github_oauth_state')?.value ?? null;

  if (!code || !state || !storedState || state !== storedState) {
    return new Response('Invalid OAuth state', { status: 400 });
  }

  try {
    const tokens = await github.validateAuthorizationCode(code);
    const accessToken = tokens.accessToken();

    // Fetch user info
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'User-Agent': 'Antora-Themes-Site',
      },
    });
    const githubUser: GitHubUser = await userResponse.json();

    // Fetch primary email if not public
    let email = githubUser.email;
    if (!email) {
      const emailResponse = await fetch('https://api.github.com/user/emails', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'User-Agent': 'Antora-Themes-Site',
        },
      });
      const emails: GitHubEmail[] = await emailResponse.json();
      const primaryEmail = emails.find((e) => e.primary && e.verified);
      email = primaryEmail?.email ?? null;
    }

    // Check if OAuth account exists
    const existingAccount = await db.query.oauthAccounts.findFirst({
      where: and(
        eq(oauthAccounts.provider, 'github'),
        eq(oauthAccounts.providerUserId, String(githubUser.id))
      ),
    });

    let userId: string;

    if (existingAccount) {
      userId = existingAccount.userId;
    } else {
      // Check if user with same email exists
      let existingUser = email
        ? await db.query.users.findFirst({
            where: eq(users.email, email),
          })
        : null;

      if (existingUser) {
        userId = existingUser.id;
      } else {
        // Create new user
        userId = generateUserId();
        await db.insert(users).values({
          id: userId,
          email: email,
          name: githubUser.name ?? githubUser.login,
          avatarUrl: githubUser.avatar_url,
        });
      }

      // Create OAuth account link
      await db.insert(oauthAccounts).values({
        id: generateUserId(),
        userId: userId,
        provider: 'github',
        providerUserId: String(githubUser.id),
        providerUsername: githubUser.login,
        accessToken: accessToken,
      });
    }

    // Create session
    const session = await lucia.createSession(userId, {});
    const sessionCookie = lucia.createSessionCookie(session.id);

    context.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    context.cookies.delete('github_oauth_state', { path: '/' });

    return context.redirect('/');
  } catch (error) {
    console.error('GitHub OAuth error:', error);
    return new Response('OAuth authentication failed', { status: 500 });
  }
}
