import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, SALT_ROUNDS);
}

export async function comparePassword(plaintext: string, hash: string): Promise<boolean> {
  // Support legacy plaintext passwords during migration (seed data)
  // If hash doesn't look like a bcrypt hash, compare directly then upgrade
  if (!hash.startsWith('$2')) {
    // Legacy plaintext match
    return plaintext === hash;
  }
  return bcrypt.compare(plaintext, hash);
}
