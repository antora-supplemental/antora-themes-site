import type { APIContext } from 'astro';
import { github } from '../../../../lib/auth';
import { generateState } from 'arctic';

export async function GET(context: APIContext): Promise<Response> {
  if (!github) {
    return new Response('GitHub OAuth not configured', { status: 503 });
  }

  const state = generateState();
  const url = github.createAuthorizationURL(state, ['user:email']);

  context.cookies.set('github_oauth_state', state, {
    path: '/',
    secure: import.meta.env.PROD,
    httpOnly: true,
    maxAge: 60 * 10, // 10 minutes
    sameSite: 'lax',
  });

  return context.redirect(url.toString());
}
