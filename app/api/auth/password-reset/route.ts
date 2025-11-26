
import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateVerificationToken } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-response';
import { jsonResponse } from '@/lib/middleware';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { email } = body;

        if (!email) {
            return jsonResponse(errorResponse('Email is required'), 400);
        }

        const { data: user } = await supabaseAdmin
            .from('users')
            .select('id, email')
            .eq('email', email)
            .maybeSingle();

        if (!user) {
            // Return success even if user not found to prevent email enumeration
            return jsonResponse(
                successResponse(null, 'If an account exists, a reset link has been sent.'),
                200
            );
        }

        const { token, expiresAt } = generateVerificationToken();

        const { error } = await supabaseAdmin
            .from('users')
            .update({
                verification_token: token,
                verification_token_expires_at: expiresAt.toISOString(),
            })
            .eq('id', user.id);

        if (error) {
            return jsonResponse(errorResponse('Failed to generate reset token'), 500);
        }

        // In development, return the token directly for manual entry
        // In production, send via email instead
        console.log(`Password reset token for ${email}: ${token}`);

        return jsonResponse(
            successResponse(
                { token }, // Return token for manual entry
                'Password reset token generated. Use it to reset your password.'
            ),
            200
        );
    } catch (error: any) {
        console.error('Password reset request error:', error);
        return jsonResponse(
            errorResponse(error.message || 'Internal server error'),
            500
        );
    }
}
