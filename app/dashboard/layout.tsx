'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Home, Heart, MessageCircle, Users, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import { NotificationBell } from '@/components/notification-bell';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/auth/login');
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const navItems = [
    { icon: Home, label: 'Feed', href: '/dashboard' },
    { icon: MessageCircle, label: 'Posts', href: '/dashboard/posts' },
    { icon: Users, label: 'Users', href: '/dashboard/users' },
  ];

  if (user.is_admin) {
    navItems.push({ icon: Menu, label: 'Admin', href: '/dashboard/admin' });
  }

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="fixed top-0 w-full bg-white shadow-sm z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm">
              S
            </div>
            <span className="hidden md:inline">SocialConnect</span>
          </Link>

          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="md:hidden p-2"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden md:flex items-center gap-2">
            <NotificationBell />
            <span className="text-sm text-slate-600">
              {user.first_name} {user.last_name}
            </span>
            <Button
              onClick={handleLogout}
              variant="ghost"
              size="sm"
              className="text-red-600 hover:text-red-700"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </nav>

      <div className="pt-16 grid grid-cols-1 md:grid-cols-4 gap-6 max-w-7xl mx-auto p-4">
        <aside
          className={`md:col-span-1 ${sidebarOpen ? 'block' : 'hidden md:block'
            }`}
        >
          <div className="bg-white rounded-lg shadow p-4 space-y-2 sticky top-20">
            <div className="pb-4 border-b">
              <div className="text-sm font-semibold text-slate-900">
                {user.username}
              </div>
              <div className="text-xs text-slate-500">{user.email}</div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{item.label}</span>
                </Link>
              ))}
            </nav>

            <div className="pt-4 border-t mt-4">
              <Link href="/dashboard/profile">
                <Button variant="outline" className="w-full text-sm">
                  Edit Profile
                </Button>
              </Link>
            </div>

            <Button
              onClick={handleLogout}
              variant="ghost"
              className="w-full text-red-600 hover:text-red-700 justify-start"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </aside>

        <main className="md:col-span-3">{children}</main>
      </div>
    </div>
  );
}
