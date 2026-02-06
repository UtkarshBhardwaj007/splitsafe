'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Button, Spinner, Badge } from '@/components/ui';
import { WalletExportModal } from '@/components/wallet';
import { authFetch } from '@/context/AuthContext';

interface WalletBalance {
  free: string;
  reserved: string;
  total: string;
  formatted: string;
}

export default function WalletPage() {
  const [address, setAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<WalletBalance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchWallet = useCallback(async () => {
    try {
      const response = await authFetch('/api/wallet');
      const data = await response.json();
      if (data.success) {
        setAddress(data.wallet.address);
      }
    } catch (error) {
      console.error('Failed to fetch wallet:', error);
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
    } catch (error) {
      console.error('Failed to fetch balance:', error);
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
      // Fallback
    }
  };

  const formatBalance = (value: string) => {
    const num = BigInt(value);
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const whole = num / divisor;
    const fraction = (num % divisor).toString().padStart(decimals, '0');
    return `${whole}.${fraction.slice(0, 4)}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-primary">Wallet</h1>
        <p className="text-secondary mt-1">
          Manage your Paseo Asset Hub wallet
        </p>
      </div>

      <div className="space-y-6">
        {/* Balance Card */}
        <Card>
          <CardContent className="p-0">
            <div className="bg-gradient-to-r from-primary to-accent rounded-xl p-6 text-white">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm opacity-80">Total Balance</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchBalance}
                  disabled={isRefreshing}
                  className="text-white hover:bg-white/10"
                >
                  {isRefreshing ? (
                    <Spinner size="sm" className="text-white" />
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  )}
                </Button>
              </div>
              <p className="text-4xl font-bold">
                {balance?.formatted || '0.0000 PAS'}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="bg-white/10 text-white border-white/20">
                  Paseo Asset Hub
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Balance Details */}
        {balance && (
          <Card>
            <CardHeader>
              <CardTitle>Balance Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-success/5 border border-success/20 rounded-lg">
                  <p className="text-sm text-secondary mb-1">Available (Free)</p>
                  <p className="text-xl font-bold text-success">
                    {formatBalance(balance.free)} PAS
                  </p>
                </div>
                <div className="p-4 bg-warning/5 border border-warning/20 rounded-lg">
                  <p className="text-sm text-secondary mb-1">Reserved</p>
                  <p className="text-xl font-bold text-warning">
                    {formatBalance(balance.reserved)} PAS
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Wallet Address */}
        <Card>
          <CardHeader>
            <CardTitle>Wallet Address</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-secondary/5 rounded-lg">
              <div className="flex items-center justify-between gap-4">
                <code className="font-mono text-sm break-all">{address}</code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyAddress}
                  className="shrink-0"
                >
                  {copied ? (
                    <>
                      <svg className="w-4 h-4 mr-2 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Copied
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <a
                href="https://faucet.polkadot.io/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="success" className="w-full">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Get Test PAS from Faucet
                </Button>
              </a>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowExportModal(true)}
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Export Recovery Phrase
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Network Info */}
        <Card>
          <CardHeader>
            <CardTitle>Network Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-secondary/10">
                <span className="text-secondary">Network</span>
                <span className="font-medium">Paseo Asset Hub (Testnet)</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-secondary/10">
                <span className="text-secondary">Token</span>
                <span className="font-medium">PAS</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-secondary/10">
                <span className="text-secondary">Decimals</span>
                <span className="font-medium">12</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-secondary">RPC Endpoint</span>
                <code className="text-sm font-mono bg-secondary/10 px-2 py-1 rounded">
                  wss://asset-hub-paseo-rpc.n.dwellir.com
                </code>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <WalletExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
      />
    </div>
  );
}
