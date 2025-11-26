'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Loader2, Users, FileText, BarChart3 } from 'lucide-react';

interface AdminStats {
  total_users: number;
  active_users: number;
  total_posts: number;
  active_today: number;
}

export default function AdminPage() {
  const router = useRouter();
  const { accessToken, user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user && !user.is_admin) {
      router.push('/dashboard');
      return;
    }

    if (accessToken) {
      fetchStats();
    }
  }, [accessToken, user, router]);

  const fetchStats = async () => {
    if (!accessToken) return;
    setIsLoading(true);

    try {
      const response = await fetch('/api/admin/stats', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      toast.error('Failed to load statistics');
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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Total Users</p>
                <p className="text-2xl font-bold mt-2">{stats.total_users}</p>
              </div>
              <Users className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Active Users</p>
                <p className="text-2xl font-bold mt-2">{stats.active_users}</p>
              </div>
              <Users className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Total Posts</p>
                <p className="text-2xl font-bold mt-2">{stats.total_posts}</p>
              </div>
              <FileText className="w-8 h-8 text-purple-600 opacity-20" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-600 text-sm">Active Today</p>
                <p className="text-2xl font-bold mt-2">{stats.active_today}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-orange-600 opacity-20" />
            </div>
          </Card>
        </div>
      )}

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Admin Tools</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            onClick={() => router.push('/dashboard/admin/users')}
            className="justify-start"
            variant="outline"
          >
            <Users className="mr-2 h-4 w-4" />
            Manage Users
          </Button>
          <Button
            onClick={() => router.push('/dashboard/admin/posts')}
            className="justify-start"
            variant="outline"
          >
            <FileText className="mr-2 h-4 w-4" />
            Manage Posts
          </Button>
        </div>
      </Card>
    </div>
  );
}
