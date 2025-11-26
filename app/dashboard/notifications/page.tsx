'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { Loader2, Bell } from 'lucide-react';

interface Notification {
  id: string;
  notification_type: string;
  content: string;
  is_read: boolean;
  created_at: string;
  triggered_by_user?: {
    id: string;
    username: string;
  };
}

export default function NotificationsPage() {
  const { accessToken } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (accessToken) {
      fetchNotifications();
    }
  }, [accessToken]);

  const fetchNotifications = async () => {
    if (!accessToken) return;
    setIsLoading(true);

    try {
      const response = await fetch('/api/notifications', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        setNotifications(data.data.notifications || []);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast.error('Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Notifications</h1>

      {notifications.length === 0 ? (
        <Card className="p-12 text-center">
          <Bell className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600">No notifications yet</p>
        </Card>
      ) : (
        notifications.map((notification) => (
          <Card
            key={notification.id}
            className={`p-4 ${
              !notification.is_read ? 'bg-blue-50 border-blue-200' : ''
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="w-3 h-3 rounded-full bg-blue-600 flex-shrink-0 mt-1.5"></div>
              <div className="flex-1">
                <p className="text-sm">
                  <span className="font-semibold">
                    {notification.triggered_by_user?.username}
                  </span>{' '}
                  {notification.content}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {new Date(notification.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
}
