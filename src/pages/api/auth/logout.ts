import type { APIContext } from 'astro';
import { lucia } from '../../../lib/auth';

export async function POST(context: APIContext): Promise<Response> {
  const sessionId = lucia.readSessionCookie(context.request.headers.get('Cookie') ?? '');
  
  if (sessionId) {
    await lucia.invalidateSession(sessionId);
  }
  
  const sessionCookie = lucia.createBlankSessionCookie();
  context.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
  
  return context.redirect('/');
}

export async function GET(context: APIContext): Promise<Response> {
  return POST(context);
}
