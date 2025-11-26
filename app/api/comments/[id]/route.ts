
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

        const { id } = params;

        const { data: comment, error: getError } = await supabaseAdmin
            .from('comments')
            .select('author_id, post_id')
            .eq('id', id)
            .single();

        if (getError || !comment) {
            return jsonResponse(errorResponse('Comment not found'), 404);
        }

        // Allow deletion if user is author of comment OR author of the post OR admin
        let canDelete = comment.author_id === auth.userId;

        if (!canDelete) {
            const { data: post } = await supabaseAdmin
                .from('posts')
                .select('author_id')
                .eq('id', comment.post_id)
                .single();

            if (post && post.author_id === auth.userId) {
                canDelete = true;
            }
        }

        if (!canDelete) {
            const { data: user } = await supabaseAdmin
                .from('users')
                .select('is_admin')
                .eq('id', auth.userId)
                .single();

            if (user?.is_admin) {
                canDelete = true;
            }
        }

        if (!canDelete) {
            return jsonResponse(
                errorResponse('You do not have permission to delete this comment'),
                403
            );
        }

        const { error: deleteError } = await supabaseAdmin
            .from('comments')
            .delete()
            .eq('id', id);

        if (deleteError) {
            return jsonResponse(errorResponse('Failed to delete comment'), 500);
        }

        return jsonResponse(successResponse(null, 'Comment deleted successfully'), 200);
    } catch (error: any) {
        console.error('Delete comment error:', error);
        return jsonResponse(
            errorResponse(error.message || 'Internal server error'),
            500
        );
    }
}
