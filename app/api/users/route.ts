import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function GET(req: NextRequest) {
    try {
        const auth = await authenticateToken(req);

        if (auth.error || !auth.userId) {
            return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
        }

        const { searchParams } = new URL(req.url);
        const query = searchParams.get('query');
        const limit = parseInt(searchParams.get('limit') || '20');

        let dbQuery = supabaseAdmin
            .from('users')
            .select('id, username, first_name, last_name, avatar_url, bio')
            .neq('id', auth.userId) // Exclude current user
            .limit(limit);

        if (query) {
            dbQuery = dbQuery.or(`username.ilike.%${query}%,first_name.ilike.%${query}%,last_name.ilike.%${query}%`);
        }

        const { data: users, error } = await dbQuery;

        if (error) {
            return jsonResponse(errorResponse('Failed to fetch users'), 500);
        }

        return jsonResponse(successResponse(users), 200);
    } catch (error: any) {
        console.error('Search users error:', error);
        return jsonResponse(
            errorResponse(error.message || 'Internal server error'),
            500
        );
    }
}
