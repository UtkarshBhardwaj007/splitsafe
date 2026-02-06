'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Button, Spinner } from '@/components/ui';
import { authFetch } from '@/context/AuthContext';

interface WalletBalance {
  free: string;
  reserved: string;
  total: string;
  formatted: string;
}

interface WalletCardProps {
  onExport?: () => void;
}

export function WalletCard({ onExport }: WalletCardProps) {
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchWallet = useCallback(async () => {
    try {
      const response = await authFetch('/api/wallet');
      const data = await response.json();
      if (data.success) {
        setAddress(data.wallet.address);
      } else {
        setError('Wallet not found');
      }
    } catch {
      setError('Failed to load wallet');
    }
  }, []);

  const fetchBalance = useCallback(async () => {
    if (!address) return;

    setIsRefreshing(true);
    try {
      const response = await authFetch('/api/wallet/balance');
      const data = await response.json();
      if (data.success) {
        setBalance(data.balance);
      }
    } catch {
      // Silently fail for balance fetch
    } finally {
      setIsRefreshing(false);
    }
  }, [address]);

  useEffect(() => {
    fetchWallet().finally(() => setIsLoading(false));
  }, [fetchWallet]);

  useEffect(() => {
    if (address) {
      fetchBalance();
    }
  }, [address, fetchBalance]);

  const copyAddress = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = address;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const truncateAddress = (addr: string) => {
    if (addr.length <= 16) return addr;
    return `${addr.slice(0, 8)}...${addr.slice(-8)}`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Spinner />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <p className="text-warning">{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            Your Wallet
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchBalance}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <Spinner size="sm" />
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Balance Display */}
        <div className="bg-gradient-to-r from-primary to-accent rounded-xl p-4 text-white">
          <p className="text-sm opacity-80">Total Balance</p>
          <p className="text-2xl font-bold mt-1">
            {balance?.formatted || '0.0000 PAS'}
          </p>
        </div>

        {/* Address */}
        <div>
          <p className="text-sm text-secondary mb-2">Wallet Address</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 bg-secondary/10 px-3 py-2 rounded-lg text-sm font-mono overflow-hidden">
              {address ? truncateAddress(address) : '---'}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={copyAddress}
              className="shrink-0"
            >
              {copied ? (
                <svg className="w-4 h-4 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              )}
            </Button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onExport}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Export Keys
          </Button>
          <a
            href="https://faucet.polkadot.io/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button variant="success" size="sm" className="w-full">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Get Test PAS
            </Button>
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
