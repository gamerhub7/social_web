'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/lib/auth-context';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

export interface Comment {
    id: string;
    content: string;
    created_at: string;
    author_id: string;
    users: {
        id: string;
        username: string;
        avatar_url: string | null;
        first_name: string;
        last_name: string;
    };
}

interface CommentListProps {
    postId: string;
    comments: Comment[];
    onCommentAddedAction: (comment: Comment) => void;
    onCommentDeletedAction: (commentId: string) => void;
    postAuthorId: string;
}

const formSchema = z.object({
    content: z.string().min(1, 'Content is required').max(500, 'Content must be less than 500 characters'),
});

export function CommentList({ postId, comments, onCommentAddedAction, onCommentDeletedAction, postAuthorId }: CommentListProps) {
    const { user, accessToken } = useAuth();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            content: '',
        },
    });

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        if (!accessToken) {
            toast.error('You must be logged in to comment');
            return;
        }

        try {
            setIsSubmitting(true);
            const response = await fetch(`/api/posts/${postId}/comments`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify(values),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to create comment');
            }

            toast.success('Comment added');
            form.reset();
            onCommentAddedAction(data.data);
        } catch (error: any) {
            console.error('Error creating comment:', error);
            toast.error(error.message || 'Failed to create comment');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (commentId: string) => {
        if (!accessToken) return;

        try {
            setDeletingId(commentId);
            const response = await fetch(`/api/comments/${commentId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to delete comment');
            }

            toast.success('Comment deleted');
            onCommentDeletedAction(commentId);
        } catch (error: any) {
            console.error('Error deleting comment:', error);
            toast.error(error.message || 'Failed to delete comment');
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="flex gap-4">
                    <FormField
                        control={form.control}
                        name="content"
                        render={({ field }) => (
                            <FormItem className="flex-1">
                                <FormControl>
                                    <Textarea
                                        placeholder="Write a comment..."
                                        className="resize-none min-h-[80px]"
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <Button type="submit" disabled={isSubmitting} className="self-end">
                        {isSubmitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                    </Button>
                </form>
            </Form>

            <div className="space-y-4">
                {comments.map((comment) => {
                    const isAuthor = user?.id === comment.author_id;
                    const isPostAuthor = user?.id === postAuthorId;
                    const isAdmin = user?.is_admin;
                    const canDelete = isAuthor || isPostAuthor || isAdmin;

                    return (
                        <div key={comment.id} className="flex gap-3 p-4 border rounded-lg bg-card/50">
                            <Link href={`/dashboard/users/${comment.author_id}`}>
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={comment.users.avatar_url || undefined} />
                                    <AvatarFallback>
                                        {comment.users.username.slice(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                            </Link>
                            <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Link
                                            href={`/dashboard/users/${comment.author_id}`}
                                            className="font-semibold text-sm hover:underline"
                                        >
                                            {comment.users.first_name} {comment.users.last_name}
                                        </Link>
                                        <span className="text-xs text-muted-foreground">
                                            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                                        </span>
                                    </div>
                                    {canDelete && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                            onClick={() => handleDelete(comment.id)}
                                            disabled={deletingId === comment.id}
                                        >
                                            {deletingId === comment.id ? (
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                            ) : (
                                                <Trash2 className="h-3 w-3" />
                                            )}
                                        </Button>
                                    )}
                                </div>
                                <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
