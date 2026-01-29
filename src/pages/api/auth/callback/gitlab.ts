import type { APIContext } from 'astro';
import { gitlab, lucia, generateUserId } from '../../../../lib/auth';
import { db, users, oauthAccounts } from '../../../../db';
import { eq, and } from 'drizzle-orm';

interface GitLabUser {
  id: number;
  username: string;
  name: string;
  email: string | null;
  avatar_url: string;
}

export async function GET(context: APIContext): Promise<Response> {
  if (!gitlab) {
    return new Response('GitLab OAuth not configured', { status: 503 });
  }

  const code = context.url.searchParams.get('code');
  const state = context.url.searchParams.get('state');
  const storedState = context.cookies.get('gitlab_oauth_state')?.value ?? null;

  if (!code || !state || !storedState || state !== storedState) {
    return new Response('Invalid OAuth state', { status: 400 });
  }

  try {
    const tokens = await gitlab.validateAuthorizationCode(code);
    const accessToken = tokens.accessToken();

    // Fetch user info
    const userResponse = await fetch('https://gitlab.com/api/v4/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    const gitlabUser: GitLabUser = await userResponse.json();

    // Check if OAuth account exists
    const existingAccount = await db.query.oauthAccounts.findFirst({
      where: and(
        eq(oauthAccounts.provider, 'gitlab'),
        eq(oauthAccounts.providerUserId, String(gitlabUser.id))
      ),
    });

    let userId: string;

    if (existingAccount) {
      userId = existingAccount.userId;
    } else {
      // Check if user with same email exists
      let existingUser = gitlabUser.email
        ? await db.query.users.findFirst({
            where: eq(users.email, gitlabUser.email),
          })
        : null;

      if (existingUser) {
        userId = existingUser.id;
      } else {
        userId = generateUserId();
        await db.insert(users).values({
          id: userId,
          email: gitlabUser.email,
          name: gitlabUser.name ?? gitlabUser.username,
          avatarUrl: gitlabUser.avatar_url,
        });
      }

      await db.insert(oauthAccounts).values({
        id: generateUserId(),
        userId: userId,
        provider: 'gitlab',
        providerUserId: String(gitlabUser.id),
        providerUsername: gitlabUser.username,
        accessToken: accessToken,
      });
    }

    const session = await lucia.createSession(userId, {});
    const sessionCookie = lucia.createSessionCookie(session.id);

    context.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    context.cookies.delete('gitlab_oauth_state', { path: '/' });

    return context.redirect('/');
  } catch (error) {
    console.error('GitLab OAuth error:', error);
    return new Response('OAuth authentication failed', { status: 500 });
  }
}
