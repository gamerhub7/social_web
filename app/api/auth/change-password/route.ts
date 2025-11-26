
import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { comparePasswords, hashPassword, validatePassword } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function POST(req: NextRequest) {
    try {
        const auth = await authenticateToken(req);

        if (auth.error || !auth.userId) {
            return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
        }

        const body = await req.json();
        const { currentPassword, newPassword } = body;

        if (!currentPassword || !newPassword) {
            return jsonResponse(
                errorResponse('Current and new passwords are required'),
                400
            );
        }

        const { data: user } = await supabaseAdmin
            .from('users')
            .select('encrypted_password')
            .eq('id', auth.userId)
            .single();

        if (!user) {
            return jsonResponse(errorResponse('User not found'), 404);
        }

        const isMatch = await comparePasswords(currentPassword, user.encrypted_password);
        if (!isMatch) {
            return jsonResponse(errorResponse('Incorrect current password'), 400);
        }

        const passwordValidation = validatePassword(newPassword);
        if (!passwordValidation.valid) {
            return jsonResponse(
                errorResponse(passwordValidation.errors.join(', ')),
                400
            );
        }

        const hashedPassword = await hashPassword(newPassword);

        const { error } = await supabaseAdmin
            .from('users')
            .update({ encrypted_password: hashedPassword })
            .eq('id', auth.userId);

        if (error) {
            return jsonResponse(errorResponse('Failed to change password'), 500);
        }

        return jsonResponse(
            successResponse(null, 'Password changed successfully'),
            200
        );
    } catch (error: any) {
        console.error('Change password error:', error);
        return jsonResponse(
            errorResponse(error.message || 'Internal server error'),
            500
        );
    }
}
