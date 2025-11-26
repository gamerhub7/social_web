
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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    const { data: notifications, error, count } = await supabaseAdmin
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', auth.userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return jsonResponse(errorResponse('Failed to fetch notifications'), 500);
    }

    return jsonResponse(
      successResponse({
        notifications,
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
    console.error('Fetch notifications error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await authenticateToken(req);

    if (auth.error || !auth.userId) {
      return jsonResponse(errorResponse(auth.error || 'Unauthorized'), 401);
    }

    const body = await req.json();
    const { notification_ids } = body; // Array of IDs to mark as read, or 'all'

    let query = supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', auth.userId);

    if (Array.isArray(notification_ids) && notification_ids.length > 0) {
      query = query.in('id', notification_ids);
    } else if (notification_ids !== 'all') {
      // If not array and not 'all', maybe single ID or invalid.
      // If body is empty, maybe mark all? Let's require 'all' or ids.
      return jsonResponse(errorResponse('Invalid request'), 400);
    }

    const { error } = await query;

    if (error) {
      return jsonResponse(errorResponse('Failed to update notifications'), 500);
    }

    return jsonResponse(successResponse(null, 'Notifications marked as read'), 200);

  } catch (error: any) {
    console.error('Update notifications error:', error);
    return jsonResponse(
      errorResponse(error.message || 'Internal server error'),
      500
    );
  }
}
