import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { comparePasswords, generateTokens } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-response';
import { jsonResponse } from '@/lib/middleware';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, username, password } = body;

    if (!password) {
      return jsonResponse(errorResponse('Password is required'), 400);
    }

    if (!email && !username) {
      return jsonResponse(
        errorResponse('Email or username is required'),
        400
      );
    }

    let query = supabaseAdmin.from('users').select();

    if (email) {
      query = query.eq('email', email);
    } else if (username) {
      query = query.eq('username', username);
    }

    const { data: users, error: queryError } = await query;

    if (queryError || !users || users.length === 0) {
      return jsonResponse(
        errorResponse('Invalid credentials'),
        401
      );
    }

    const user = users[0];

    if (!user.email_verified) {
      return jsonResponse(
        errorResponse('Please verify your email before logging in'),
        403
      );
    }

    if (!user.is_active) {
      return jsonResponse(
        errorResponse('Account is disabled'),
        403
      );
    }

    const passwordMatch = await comparePasswords(password, user.encrypted_password);

    if (!passwordMatch) {
      return jsonResponse(
        errorResponse('Invalid credentials'),
        401
      );
    }

    await supabaseAdmin
      .from('users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', user.id);

    const { accessToken, refreshToken, expiresIn } = generateTokens(
      user.id,
      user.email
    );

    return jsonResponse(
      successResponse(
        {
          user: {
            id: user.id,
            email: user.email,
            username: user.username,
            first_name: user.first_name,
            last_name: user.last_name,
            is_admin: user.is_admin,
          },
          tokens: {
            accessToken,
            refreshToken,
            expiresIn,
          },
        },
        'Login successful'
      ),
      200
    );
  } catch (error: any) {
    console.error('Login error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
