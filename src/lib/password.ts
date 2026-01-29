import { hash, verify } from '@node-rs/argon2';

// Hash a password using Argon2
export async function hashPassword(password: string): Promise<string> {
  return await hash(password, {
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });
}

// Verify a password against a hash
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  return await verify(hash, password);
}
