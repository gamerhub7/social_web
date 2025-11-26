
import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { hashPassword, validatePassword } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-response';
import { jsonResponse } from '@/lib/middleware';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { token, password } = body;

        if (!token || !password) {
            return jsonResponse(
                errorResponse('Token and new password are required'),
                400
            );
        }

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) {
            return jsonResponse(
                errorResponse(passwordValidation.errors.join(', ')),
                400
            );
        }

        const { data: user } = await supabaseAdmin
            .from('users')
            .select('id')
            .eq('verification_token', token)
            .maybeSingle();

        if (!user) {
            return jsonResponse(errorResponse('Invalid or expired token'), 400);
        }

        // Check expiration (need to fetch expires_at first, missed in select above)
        const { data: userWithExpiry } = await supabaseAdmin
            .from('users')
            .select('verification_token_expires_at')
            .eq('id', user.id)
            .single();

        if (userWithExpiry?.verification_token_expires_at && new Date(userWithExpiry.verification_token_expires_at) < new Date()) {
            return jsonResponse(errorResponse('Token has expired'), 400);
        }

        const hashedPassword = await hashPassword(password);

        const { error } = await supabaseAdmin
            .from('users')
            .update({
                encrypted_password: hashedPassword,
                verification_token: null,
                verification_token_expires_at: null,
            })
            .eq('id', user.id);

        if (error) {
            return jsonResponse(errorResponse('Failed to reset password'), 500);
        }

        return jsonResponse(
            successResponse(null, 'Password has been reset successfully'),
            200
        );
    } catch (error: any) {
        console.error('Password reset confirm error:', error);
        return jsonResponse(
            errorResponse(error.message || 'Internal server error'),
            500
        );
    }
}
