import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { generateToken } from '@/lib/auth';
import { createWallet, storeWallet } from '@/services/blockchain/wallet';
import type { AuthUser, RegisterData, LoginCredentials } from '@/types';

export interface RegisterResult {
  success: boolean;
  user?: AuthUser;
  token?: string;
  error?: string;
}

export interface LoginResult {
  success: boolean;
  user?: AuthUser;
  token?: string;
  error?: string;
}

// Register a new user with auto wallet creation
export async function registerUser(data: RegisterData): Promise<RegisterResult> {
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: data.email.toLowerCase() },
          { username: data.username.toLowerCase() },
        ],
      },
    });

    if (existingUser) {
      return {
        success: false,
        error: existingUser.email === data.email.toLowerCase()
          ? 'Email already registered'
          : 'Username already taken',
      };
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user
    const user = await prisma.user.create({
      data: {
        username: data.username.toLowerCase(),
        email: data.email.toLowerCase(),
        passwordHash,
      },
    });

    // Create wallet for user
    try {
      const walletData = await createWallet(data.password);
      await storeWallet(user.id, walletData);
    } catch (walletError) {
      console.error('Failed to create wallet:', walletError);
      // Don't fail registration if wallet creation fails
      // User can create wallet later
    }

    // Generate token
    const authUser: AuthUser = {
      id: user.id,
      username: user.username,
      email: user.email,
    };
    const token = generateToken(authUser);

    return {
      success: true,
      user: authUser,
      token,
    };
  } catch (error) {
    console.error('Registration error:', error);
    return {
      success: false,
      error: 'Registration failed',
    };
  }
}

// Login user
export async function loginUser(credentials: LoginCredentials): Promise<LoginResult> {
  try {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: credentials.email.toLowerCase() },
    });

    if (!user) {
      return {
        success: false,
        error: 'Invalid email or password',
      };
    }

    // Verify password
    const isValid = await verifyPassword(user.passwordHash, credentials.password);

    if (!isValid) {
      return {
        success: false,
        error: 'Invalid email or password',
      };
    }

    // Generate token
    const authUser: AuthUser = {
      id: user.id,
      username: user.username,
      email: user.email,
    };
    const token = generateToken(authUser);

    return {
      success: true,
      user: authUser,
      token,
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      success: false,
      error: 'Login failed',
    };
  }
}

// Get user by ID
export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      createdAt: true,
      updatedAt: true,
      wallet: {
        select: {
          address: true,
        },
      },
    },
  });
}

// Search users by username or email
export async function searchUsers(query: string, excludeUserId?: string) {
  return prisma.user.findMany({
    where: {
      AND: [
        {
          OR: [
            { username: { contains: query } },
            { email: { contains: query } },
          ],
        },
        excludeUserId ? { id: { not: excludeUserId } } : {},
      ],
    },
    select: {
      id: true,
      username: true,
      email: true,
    },
    take: 10,
  });
}
