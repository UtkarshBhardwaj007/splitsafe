'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Card, CardHeader, CardTitle, CardContent, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { register, user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    console.log('[RegisterPage] useEffect - authLoading:', authLoading, 'user:', user);
    if (!authLoading && user) {
      console.log('[RegisterPage] User already logged in, redirecting...');
      router.push('/dashboard');
    }
  }, [user, authLoading, router]);

  const handleSubmit = async () => {
    console.log('[RegisterPage] Register button clicked');
    setError('');

    // Validate all fields present
    if (!username || !email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    // Validate passwords match
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    // Validate password strength
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError('Password must contain at least one uppercase letter');
      return;
    }

    if (!/[a-z]/.test(password)) {
      setError('Password must contain at least one lowercase letter');
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError('Password must contain at least one number');
      return;
    }

    setIsLoading(true);

    try {
      console.log('[RegisterPage] Calling register...');
      const result = await register(username, email, password);
      console.log('[RegisterPage] Register result:', result);

      if (result.success) {
        console.log('[RegisterPage] Registration successful, redirecting to dashboard...');
        router.push('/dashboard');
      } else {
        console.log('[RegisterPage] Registration failed:', result.error);
        setError(result.error || 'Registration failed');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('[RegisterPage] Exception during registration:', err);
      setError('An error occurred during registration');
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
          <CardTitle>Create your account</CardTitle>
          <p className="text-secondary mt-2">Start managing shared expenses on-chain</p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {error && (
              <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-warning text-sm">
                {error}
              </div>
            )}

            <Input
              type="text"
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="johndoe"
              helperText="3-30 characters, letters, numbers, and underscores only"
            />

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
              placeholder="Create a strong password"
              helperText="Min 8 chars, 1 uppercase, 1 lowercase, 1 number"
            />

            <Input
              type="password"
              label="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
            />

            <div className="p-3 bg-primary/5 border border-primary/10 rounded-lg">
              <p className="text-sm text-secondary">
                <span className="font-medium text-primary">Note:</span> A blockchain wallet will be automatically created for you. Your wallet keys are encrypted with your password.
              </p>
            </div>

            <Button
              type="button"
              className="w-full"
              isLoading={isLoading}
              onClick={handleSubmit}
              disabled={!username || !email || !password || !confirmPassword || isLoading}
            >
              Create Account
            </Button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-secondary">
              Already have an account?{' '}
              <Link href="/login" className="text-primary hover:underline font-medium">
                Sign in
              </Link>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
