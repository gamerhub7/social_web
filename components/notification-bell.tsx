'use client';

import { useEffect, useState } from 'react';
import { Bell, Heart, MessageCircle, UserPlus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { toast } from 'sonner';

interface Notification {
    id: string;
    user_id: string;
    triggered_by_user_id: string | null;
    notification_type: 'new_follower' | 'post_liked' | 'new_comment' | 'mention';
    post_id: string | null;
    comment_id: string | null;
    content: string | null;
    is_read: boolean;
    created_at: string;
}

export function NotificationBell() {
    const { accessToken, user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);

    const fetchNotifications = async () => {
        if (!accessToken) return;

        try {
            const response = await fetch('/api/notifications?limit=10', {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            const data = await response.json();
            if (response.ok) {
                setNotifications(data.data.notifications);
                setUnreadCount(data.data.notifications.filter((n: Notification) => !n.is_read).length);
            }
        } catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };

    useEffect(() => {
        if (accessToken && user) {
            fetchNotifications();

            // Set auth token for Realtime
            supabase.realtime.setAuth(accessToken);

            // Real-time subscription
            const channel = supabase
                .channel('notifications-changes')
                .on(
                    'postgres_changes',
                    {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'notifications',
                        filter: `user_id=eq.${user.id}`,
                    },
                    (payload) => {
                        console.log('New notification received:', payload);
                        const newNotification = payload.new as Notification;
                        setNotifications((prev) => [newNotification, ...prev]);
                        setUnreadCount((prev) => prev + 1);
                        toast.info('New notification received');
                    }
                )
                .subscribe();

            return () => {
                supabase.removeChannel(channel);
            };
        }
    }, [accessToken, user]);

    const markAsRead = async (ids: string[]) => {
        if (!accessToken) return;
        try {
            await fetch('/api/notifications', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`,
                },
                body: JSON.stringify({ notification_ids: ids }),
            });

            setNotifications(prev => prev.map(n =>
                ids.includes(n.id) ? { ...n, is_read: true } : n
            ));
            setUnreadCount(prev => Math.max(0, prev - ids.length));
        } catch (error) {
            console.error('Error marking notifications as read:', error);
        }
    };

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);
        if (open && unreadCount > 0) {
            const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
            if (unreadIds.length > 0) {
                markAsRead(unreadIds);
            }
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'post_liked': return <Heart className="h-4 w-4 text-red-500" />;
            case 'new_comment': return <MessageCircle className="h-4 w-4 text-blue-500" />;
            case 'new_follower': return <UserPlus className="h-4 w-4 text-green-500" />;
            default: return <Bell className="h-4 w-4" />;
        }
    };

    const getLink = (notification: Notification) => {
        if (notification.post_id) {
            return `/dashboard/posts/${notification.post_id}`;
        }
        if (notification.triggered_by_user_id) {
            return `/dashboard/users/${notification.triggered_by_user_id}`;
        }
        return '#';
    };

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <span className="absolute top-0 right-0 h-4 w-4 rounded-full bg-red-500 text-[10px] font-medium text-white flex items-center justify-center">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0" align="end">
                <div className="p-4 border-b">
                    <h4 className="font-semibold">Notifications</h4>
                </div>
                <ScrollArea className="h-[300px]">
                    {notifications.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground text-sm">
                            No notifications
                        </div>
                    ) : (
                        <div className="divide-y">
                            {notifications.map((notification) => (
                                <Link
                                    key={notification.id}
                                    href={getLink(notification)}
                                    className={`flex items-start gap-3 p-4 hover:bg-muted/50 transition-colors ${!notification.is_read ? 'bg-muted/20' : ''}`}
                                    onClick={() => setIsOpen(false)}
                                >
                                    <div className="mt-1">
                                        {getIcon(notification.notification_type)}
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm">
                                            {notification.content || 'New notification'}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                                        </p>
                                    </div>
                                    {!notification.is_read && (
                                        <div className="h-2 w-2 rounded-full bg-blue-500 mt-2" />
                                    )}
                                </Link>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </PopoverContent>
        </Popover>
    );
}
