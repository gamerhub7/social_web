'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, Users, Zap, ArrowRight } from 'lucide-react';

export default function Home() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header
        className={`fixed top-0 w-full z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/80 backdrop-blur-md shadow-sm'
            : 'bg-transparent'
        }`}
      >
        <nav className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              S
            </div>
            <span>SocialConnect</span>
          </Link>

          <div className="flex gap-3">
            <Link href="/auth/login">
              <Button variant="ghost">Login</Button>
            </Link>
            <Link href="/auth/register">
              <Button className="bg-blue-600 hover:bg-blue-700">
                Get Started
              </Button>
            </Link>
          </div>
        </nav>
      </header>

      <main className="pt-24">
        <section className="max-w-7xl mx-auto px-6 py-20 text-center">
          <div className="space-y-6">
            <h1 className="text-5xl md:text-6xl font-bold text-slate-900 leading-tight">
              Connect, Share & Engage
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Experience a modern social media platform built for meaningful
              connections and authentic engagement
            </p>

            <div className="flex gap-4 justify-center pt-8">
              <Link href="/auth/register">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
                  Start Now <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button size="lg" variant="outline">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="bg-white/50 py-20">
          <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8">
            <FeatureCard
              icon={<Users className="w-8 h-8" />}
              title="Connect"
              description="Follow friends and discover new people in your community"
            />
            <FeatureCard
              icon={<MessageCircle className="w-8 h-8" />}
              title="Engage"
              description="Share your thoughts and comments with your network"
            />
            <FeatureCard
              icon={<Heart className="w-8 h-8" />}
              title="Interact"
              description="Like and appreciate content from people you follow"
            />
            <FeatureCard
              icon={<Zap className="w-8 h-8" />}
              title="Real-time"
              description="Get instant notifications for all your interactions"
            />
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-12 text-white text-center space-y-6">
            <h2 className="text-3xl font-bold">Ready to join the community?</h2>
            <p className="text-blue-100 text-lg">
              Create your account and start connecting with others today
            </p>
            <Link href="/auth/register">
              <Button
                size="lg"
                className="bg-white text-blue-600 hover:bg-slate-100"
              >
                Create Account
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-slate-400 py-8 mt-20">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p>&copy; 2025 SocialConnect. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center space-y-3 p-6 rounded-lg hover:bg-white/50 transition-colors">
      <div className="flex justify-center text-blue-600">{icon}</div>
      <h3 className="font-semibold text-lg">{title}</h3>
      <p className="text-slate-600 text-sm">{description}</p>
    </div>
  );
}
