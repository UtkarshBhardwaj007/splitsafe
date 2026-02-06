import { Keyring } from '@polkadot/keyring';
import { mnemonicGenerate, mnemonicValidate, cryptoWaitReady } from '@polkadot/util-crypto';
import type { KeyringPair } from '@polkadot/keyring/types';
import { getApi } from './connection';
import { encryptWithPassword, decryptWithPassword, type EncryptedData } from '@/lib/crypto';
import { prisma } from '@/lib/db';

export interface WalletCreationResult {
  address: string;
  mnemonic: string;
  encryptedPrivateKey: EncryptedData;
  encryptedMnemonic: EncryptedData;
}

export interface WalletData {
  address: string;
  encryptedPrivateKey: string;
  encryptedMnemonic: string;
  encryptionSalt: string;
  encryptionNonce: string;
}

// Create a new wallet with encrypted keys
export async function createWallet(password: string): Promise<WalletCreationResult> {
  // Wait for WASM crypto to be ready
  await cryptoWaitReady();

  // Generate mnemonic
  const mnemonic = mnemonicGenerate();

  if (!mnemonicValidate(mnemonic)) {
    throw new Error('Failed to generate valid mnemonic');
  }

  // Create keyring and derive keypair
  const keyring = new Keyring({ type: 'sr25519', ss58Format: 0 });
  const pair = keyring.addFromMnemonic(mnemonic);

  // For SR25519, we can't extract the raw private key, so we store the mnemonic encrypted
  // Encrypt the mnemonic with user's password
  const encryptedMnemonic = await encryptWithPassword(mnemonic, password);
  const encryptedPrivateKey = await encryptWithPassword(mnemonic, password); // Store mnemonic as "private key"

  return {
    address: pair.address,
    mnemonic,
    encryptedPrivateKey,
    encryptedMnemonic,
  };
}

// Store wallet in database
export async function storeWallet(
  userId: string,
  walletData: WalletCreationResult
): Promise<void> {
  await prisma.wallet.create({
    data: {
      userId,
      address: walletData.address,
      encryptedPrivateKey: walletData.encryptedPrivateKey.ciphertext,
      encryptedMnemonic: walletData.encryptedMnemonic.ciphertext,
      encryptionSalt: walletData.encryptedMnemonic.salt,
      encryptionNonce: walletData.encryptedMnemonic.nonce,
    },
  });
}

// Get wallet from database
export async function getWalletByUserId(userId: string): Promise<WalletData | null> {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
  });

  if (!wallet) return null;

  return {
    address: wallet.address,
    encryptedPrivateKey: wallet.encryptedPrivateKey,
    encryptedMnemonic: wallet.encryptedMnemonic,
    encryptionSalt: wallet.encryptionSalt,
    encryptionNonce: wallet.encryptionNonce,
  };
}

// Decrypt and recover keypair from stored wallet
export async function recoverKeypair(
  walletData: WalletData,
  password: string
): Promise<KeyringPair> {
  // Wait for WASM crypto to be ready
  await cryptoWaitReady();

  const encryptedData: EncryptedData = {
    ciphertext: walletData.encryptedMnemonic,
    salt: walletData.encryptionSalt,
    nonce: walletData.encryptionNonce,
  };

  const mnemonic = await decryptWithPassword(encryptedData, password);

  const keyring = new Keyring({ type: 'sr25519', ss58Format: 0 });
  return keyring.addFromMnemonic(mnemonic);
}

// Export mnemonic (requires password verification)
export async function exportMnemonic(
  walletData: WalletData,
  password: string
): Promise<string> {
  const encryptedData: EncryptedData = {
    ciphertext: walletData.encryptedMnemonic,
    salt: walletData.encryptionSalt,
    nonce: walletData.encryptionNonce,
  };

  return decryptWithPassword(encryptedData, password);
}

// Get balance for an address
export async function getBalance(address: string): Promise<{
  free: bigint;
  reserved: bigint;
  total: bigint;
  formatted: string;
}> {
  const api = await getApi();

  const accountInfo = await api.query.system.account(address) as unknown as { data: { free: { toString: () => string }; reserved: { toString: () => string } } };
  const { data } = accountInfo;

  const free = BigInt(data.free.toString());
  const reserved = BigInt(data.reserved.toString());
  const total = free + reserved;

  // PAS uses 12 decimal places (chain properties report 10, which is incorrect for display)
  const decimals = 12;
  const divisor = BigInt(10 ** decimals);
  const wholePart = total / divisor;
  const fractionalPart = total % divisor;
  const formatted = `${wholePart}.${fractionalPart.toString().padStart(decimals, '0').slice(0, 4)} PAS`;

  return {
    free,
    reserved,
    total,
    formatted,
  };
}

// Validate an address
export function isValidAddress(address: string): boolean {
  try {
    const keyring = new Keyring({ type: 'sr25519' });
    keyring.decodeAddress(address);
    return true;
  } catch {
    return false;
  }
}
