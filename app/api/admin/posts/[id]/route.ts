import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { data: adminUser } = await supabaseAdmin
      .from('users')
      .select('is_admin')
      .eq('id', auth.userId)
      .single();

    if (!adminUser?.is_admin) {
      return jsonResponse(errorResponse('Admin access required'), 403);
    }

    const { id } = params;

    const { data: post, error: getError } = await supabaseAdmin
      .from('posts')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (getError || !post) {
      return jsonResponse(errorResponse('Post not found'), 404);
    }

    const { error: deleteError } = await supabaseAdmin
      .from('posts')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return jsonResponse(errorResponse('Failed to delete post'), 500);
    }

    return jsonResponse(
      successResponse(null, 'Post deleted successfully'),
      200
    );
  } catch (error: any) {
    console.error('Delete post error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
