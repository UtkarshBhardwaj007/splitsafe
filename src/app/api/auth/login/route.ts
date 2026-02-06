import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { loginUser } from '@/services/auth.service';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  try {
    console.log('[Login API] Received login request');
    const body = await request.json();

    // Validate input
    const validationResult = loginSchema.safeParse(body);
    if (!validationResult.success) {
      console.log('[Login API] Validation failed:', validationResult.error.errors[0].message);
      return NextResponse.json(
        {
          success: false,
          error: validationResult.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    const { email, password } = validationResult.data;
    console.log('[Login API] Attempting login for:', email);

    // Login user
    const result = await loginUser({ email, password });
    console.log('[Login API] Login result:', { success: result.success, hasToken: !!result.token, hasUser: !!result.user });

    if (!result.success) {
      console.log('[Login API] Login failed:', result.error);
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 401 }
      );
    }

    if (!result.token) {
      console.log('[Login API] WARNING: No token generated!');
      return NextResponse.json(
        { success: false, error: 'Token generation failed' },
        { status: 500 }
      );
    }

    console.log('[Login API] Login successful, returning token');

    // Return token in response body (client will store in localStorage)
    // Also set cookie as backup for SSR/middleware
    const response = NextResponse.json({
      success: true,
      user: result.user,
      token: result.token, // Include token in response for client-side storage
    });

    // Still set cookie as backup
    response.cookies.set({
      name: 'auth_token',
      value: result.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('[Login API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
