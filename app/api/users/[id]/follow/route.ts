import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse, createdResponse } from '@/lib/api-response';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { id: followingId } = params;

    if (followingId === auth.userId) {
      return jsonResponse(
        errorResponse('You cannot follow yourself'),
        400
      );
    }

    const { data: targetUser } = await supabaseAdmin
      .from('users')
      .select('id')
      .eq('id', followingId)
      .maybeSingle();

    if (!targetUser) {
      return jsonResponse(errorResponse('User not found'), 404);
    }

    const { data: existingFollow } = await supabaseAdmin
      .from('follows')
      .select('id')
      .eq('follower_id', auth.userId)
      .eq('following_id', followingId)
      .maybeSingle();

    if (existingFollow) {
      return jsonResponse(
        errorResponse('You are already following this user'),
        400
      );
    }

    const { data: follow, error } = await supabaseAdmin
      .from('follows')
      .insert({
        follower_id: auth.userId,
        following_id: followingId,
      })
      .select()
      .single();

    if (error || !follow) {
      return jsonResponse(errorResponse('Failed to follow user'), 500);
    }

    await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: followingId,
        triggered_by_user_id: auth.userId,
        notification_type: 'new_follower',
        content: `Started following you`,
      });

    return jsonResponse(
      createdResponse({ id: follow.id }, 'User followed successfully'),
      201
    );
  } catch (error: any) {
    console.error('Follow error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { id: followingId } = params;

    const { error } = await supabaseAdmin
      .from('follows')
      .delete()
      .eq('follower_id', auth.userId)
      .eq('following_id', followingId);

    if (error) {
      return jsonResponse(errorResponse('Failed to unfollow user'), 500);
    }

    return jsonResponse(
      successResponse(null, 'User unfollowed successfully'),
      200
    );
  } catch (error: any) {
    console.error('Unfollow error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
