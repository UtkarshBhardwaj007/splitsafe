import argon2 from 'argon2';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

// Password hashing with Argon2id
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MB
    timeCost: 3,
    parallelism: 4,
  });
}

export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

// AES-256-GCM encryption for private key storage
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const SALT_LENGTH = 32;
const NONCE_LENGTH = 12; // 96 bits for GCM
const TAG_LENGTH = 16;

// Derive encryption key from password using Argon2id
async function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
    salt,
    raw: true,
    hashLength: KEY_LENGTH,
  });
  return Buffer.from(hash);
}

export interface EncryptedData {
  ciphertext: string; // Base64 encoded
  salt: string; // Base64 encoded
  nonce: string; // Base64 encoded
}

export async function encryptWithPassword(
  plaintext: string,
  password: string
): Promise<EncryptedData> {
  const salt = randomBytes(SALT_LENGTH);
  const nonce = randomBytes(NONCE_LENGTH);
  const key = await deriveKey(password, salt);

  const cipher = createCipheriv(ALGORITHM, key, nonce, {
    authTagLength: TAG_LENGTH,
  });

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  // Combine ciphertext and auth tag
  const ciphertextWithTag = Buffer.concat([encrypted, authTag]);

  return {
    ciphertext: ciphertextWithTag.toString('base64'),
    salt: salt.toString('base64'),
    nonce: nonce.toString('base64'),
  };
}

export async function decryptWithPassword(
  encryptedData: EncryptedData,
  password: string
): Promise<string> {
  const salt = Buffer.from(encryptedData.salt, 'base64');
  const nonce = Buffer.from(encryptedData.nonce, 'base64');
  const ciphertextWithTag = Buffer.from(encryptedData.ciphertext, 'base64');

  // Extract ciphertext and auth tag
  const ciphertext = ciphertextWithTag.subarray(0, -TAG_LENGTH);
  const authTag = ciphertextWithTag.subarray(-TAG_LENGTH);

  const key = await deriveKey(password, salt);

  const decipher = createDecipheriv(ALGORITHM, key, nonce, {
    authTagLength: TAG_LENGTH,
  });

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}
