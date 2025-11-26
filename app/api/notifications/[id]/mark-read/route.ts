import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const { id } = params;

    const { data: notification, error: getError } = await supabaseAdmin
      .from('notifications')
      .select()
      .eq('id', id)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (getError || !notification) {
      return jsonResponse(errorResponse('Notification not found'), 404);
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select()
      .single();

    if (updateError || !updated) {
      return jsonResponse(errorResponse('Failed to update notification'), 500);
    }

    return jsonResponse(successResponse(updated), 200);
  } catch (error: any) {
    console.error('Mark notification read error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
