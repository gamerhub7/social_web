import { NextRequest } from 'next/server';
import { verifyRefreshToken, generateTokens, isTokenBlacklisted } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-response';
import { jsonResponse } from '@/lib/middleware';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return jsonResponse(errorResponse('Refresh token is required'), 400);
    }

    const payload = verifyRefreshToken(refreshToken);

    if (!payload) {
      return jsonResponse(errorResponse('Invalid or expired refresh token'), 401);
    }

    const isBlacklisted = await isTokenBlacklisted(payload.jti);
    if (isBlacklisted) {
      return jsonResponse(errorResponse('Token has been revoked'), 401);
    }

    const { accessToken, refreshToken: newRefreshToken, expiresIn } = generateTokens(
      payload.userId,
      payload.email
    );

    return jsonResponse(
      successResponse(
        {
          accessToken,
          refreshToken: newRefreshToken,
          expiresIn,
        },
        'Token refreshed successfully'
      ),
      200
    );
  } catch (error: any) {
    console.error('Token refresh error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
