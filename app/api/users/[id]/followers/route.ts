import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = (page - 1) * limit;

    const { data: targetUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (!targetUser) {
      return jsonResponse(errorResponse('User not found'), 404);
    }

    const { data: followers, error, count } = await supabaseAdmin
      .from('follows')
      .select(
        `
        follower:follower_id(id, username, avatar_url, first_name, last_name)
      `,
        { count: 'exact' }
      )
      .eq('following_id', id)
      .range(offset, offset + limit - 1);

    if (error) {
      return jsonResponse(errorResponse('Failed to fetch followers'), 500);
    }

    return jsonResponse(
      successResponse({
        followers: followers?.map((f: any) => f.follower) || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          pages: Math.ceil((count || 0) / limit),
        },
      }),
      200
    );
  } catch (error: any) {
    console.error('Get followers error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
