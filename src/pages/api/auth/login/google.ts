import type { APIContext } from 'astro';
import { google } from '../../../../lib/auth';
import { generateState, generateCodeVerifier } from 'arctic';

export async function GET(context: APIContext): Promise<Response> {
  if (!google) {
    return new Response('Google OAuth not configured', { status: 503 });
  }

  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, codeVerifier, ['openid', 'email', 'profile']);

  context.cookies.set('google_oauth_state', state, {
    path: '/',
    secure: import.meta.env.PROD,
    httpOnly: true,
    maxAge: 60 * 10,
    sameSite: 'lax',
  });

  context.cookies.set('google_code_verifier', codeVerifier, {
    path: '/',
    secure: import.meta.env.PROD,
    httpOnly: true,
    maxAge: 60 * 10,
    sameSite: 'lax',
  });

  return context.redirect(url.toString());
}
