import type { APIContext } from 'astro';
import { gitlab } from '../../../../lib/auth';
import { generateState } from 'arctic';

export async function GET(context: APIContext): Promise<Response> {
  if (!gitlab) {
    return new Response('GitLab OAuth not configured', { status: 503 });
  }

  const state = generateState();
  const url = gitlab.createAuthorizationURL(state, ['read_user']);

  context.cookies.set('gitlab_oauth_state', state, {
    path: '/',
    secure: import.meta.env.PROD,
    httpOnly: true,
    maxAge: 60 * 10,
    sameSite: 'lax',
  });

  return context.redirect(url.toString());
}
