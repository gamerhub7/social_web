import { NextRequest } from 'next/server';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { verifyRefreshToken, blacklistToken } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const body = await req.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return jsonResponse(errorResponse('Refresh token is required'), 400);
    }

    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      return jsonResponse(errorResponse('Invalid refresh token'), 400);
    }

    const expiresAt = new Date(payload.exp! * 1000);
    await blacklistToken(auth.userId, payload.jti, expiresAt);

    return jsonResponse(
      successResponse(null, 'Logged out successfully'),
      200
    );
  } catch (error: any) {
    console.error('Logout error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
