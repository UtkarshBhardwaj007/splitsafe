'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card, CardHeader, CardTitle, CardContent, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { user, isLoading: authLoading, login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    console.log('[LoginPage] useEffect - authLoading:', authLoading, 'user:', user);
    if (!authLoading && user) {
      console.log('[LoginPage] User already logged in, redirecting...');
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  const handleSubmit = async () => {
    console.log('[LoginPage] Login button clicked');

    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const result = await login(email, password);
      console.log('[LoginPage] Login result:', result);

      if (result.success) {
        console.log('[LoginPage] Login successful, navigating to dashboard...');
        // Use router.push since we now have token in localStorage
        router.push('/dashboard');
      } else {
        console.log('[LoginPage] Login failed:', result.error);
        setError(result.error || 'Login failed');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('[LoginPage] Exception during login:', err);
      setError('An error occurred during login');
      setIsLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-xl">S</span>
            </div>
          </div>
          <CardTitle>Welcome back</CardTitle>
          <p className="text-secondary mt-2">Sign in to your SplitSafe account</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {error && (
              <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-warning text-sm">
                {error}
              </div>
            )}

            <Input
              type="email"
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            <Input
              type="password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />

            <Button
              type="button"
              className="w-full"
              isLoading={isLoading}
              onClick={handleSubmit}
              disabled={!email || !password || isLoading}
            >
              Sign In
            </Button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-secondary">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-primary hover:underline font-medium">
                Sign up
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
