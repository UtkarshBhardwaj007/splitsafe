import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getCurrentUser, verifyToken } from '@/lib/auth';
import { getUserById } from '@/services/auth.service';

export async function GET(request: NextRequest) {
  try {
    // Check cookie first
    const cookieStore = await cookies();
    const authCookie = cookieStore.get('auth_token');
    console.log('[Auth/Me API] auth_token cookie present:', !!authCookie);

    let payload = await getCurrentUser();

    // If no cookie, check Authorization header
    if (!payload) {
      const authHeader = request.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        const token = authHeader.slice(7);
        payload = verifyToken(token);
        console.log('[Auth/Me API] Token from Authorization header:', payload ? 'valid' : 'invalid');
      }
    }

    console.log('[Auth/Me API] JWT payload:', payload ? 'valid' : 'null');

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const user = await getUserById(payload.userId);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt,
        wallet: user.wallet ? { address: user.wallet.address } : null,
      },
    });
  } catch (error) {
    console.error('[Auth/Me API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
