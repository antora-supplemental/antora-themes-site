import { Lucia } from 'lucia';
import { DrizzleSQLiteAdapter } from '@lucia-auth/adapter-drizzle';
import { db, sessions, users } from '../db';
import { GitHub, GitLab, Google } from 'arctic';
import type { User } from '../db/schema';

// Create the Lucia adapter
const adapter = new DrizzleSQLiteAdapter(db, sessions, users);

// Create Lucia instance
export const lucia = new Lucia(adapter, {
  sessionCookie: {
    attributes: {
      secure: import.meta.env.PROD,
    },
  },
  getUserAttributes: (attributes) => {
    return {
      email: attributes.email,
      name: attributes.name,
      avatarUrl: attributes.avatarUrl,
    };
  },
});

// Extend Lucia types
declare module 'lucia' {
  interface Register {
    Lucia: typeof lucia;
    DatabaseUserAttributes: DatabaseUserAttributes;
  }
}

interface DatabaseUserAttributes {
  email: string | null;
  name: string;
  avatarUrl: string | null;
}

// OAuth providers - only initialize if credentials are set
export const github = import.meta.env.GITHUB_CLIENT_ID
  ? new GitHub(
      import.meta.env.GITHUB_CLIENT_ID,
      import.meta.env.GITHUB_CLIENT_SECRET,
      null // redirectURI will be set dynamically
    )
  : null;

export const gitlab = import.meta.env.GITLAB_CLIENT_ID
  ? new GitLab(
      import.meta.env.GITLAB_CLIENT_ID,
      import.meta.env.GITLAB_CLIENT_SECRET,
      null // redirectURI will be set dynamically
    )
  : null;

export const google = import.meta.env.GOOGLE_CLIENT_ID
  ? new Google(
      import.meta.env.GOOGLE_CLIENT_ID,
      import.meta.env.GOOGLE_CLIENT_SECRET,
      '' // redirectURI will be set dynamically
    )
  : null;

// Helper to get available providers
export function getAvailableProviders(): string[] {
  const providers: string[] = [];
  if (github) providers.push('github');
  if (gitlab) providers.push('gitlab');
  if (google) providers.push('google');
  // Email/password is always available
  providers.push('email');
  return providers;
}

// Helper to generate user ID
export function generateUserId(): string {
  return crypto.randomUUID();
}

// Helper to validate session from cookies
export async function validateSession(sessionId: string | null) {
  if (!sessionId) {
    return { user: null, session: null };
  }
  return await lucia.validateSession(sessionId);
}

// Helper to get session from Astro request
export async function getSession(request: Request) {
  const sessionId = lucia.readSessionCookie(request.headers.get('Cookie') ?? '');
  return await validateSession(sessionId);
}
