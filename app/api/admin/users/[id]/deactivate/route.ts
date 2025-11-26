import { NextRequest } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { authenticateToken, jsonResponse } from '@/lib/middleware';
import { errorResponse, successResponse } from '@/lib/api-response';

export async function POST(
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

    if (id === auth.userId) {
      return jsonResponse(
        errorResponse('You cannot deactivate your own account'),
        400
      );
    }

    const { data: user, error: getError } = await supabaseAdmin
      .from('users')
      .select('id, is_active')
      .eq('id', id)
      .maybeSingle();

    if (getError || !user) {
      return jsonResponse(errorResponse('User not found'), 404);
    }

    const newStatus = !user.is_active;

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('users')
      .update({ is_active: newStatus })
      .eq('id', id)
      .select()
      .single();

    if (updateError || !updated) {
      return jsonResponse(errorResponse('Failed to update user status'), 500);
    }

    return jsonResponse(
      successResponse(
        { id: updated.id, is_active: updated.is_active },
        `User ${newStatus ? 'activated' : 'deactivated'} successfully`
      ),
      200
    );
  } catch (error: any) {
    console.error('Deactivate user error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
