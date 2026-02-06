'use client';

import React, { useState } from 'react';
import { Modal, ModalFooter, Button, Input } from '@/components/ui';
import { authFetch } from '@/context/AuthContext';

interface WalletExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WalletExportModal({ isOpen, onClose }: WalletExportModalProps) {
  const [password, setPassword] = useState('');
  const [mnemonic, setMnemonic] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleExport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await authFetch('/api/wallet/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (data.success) {
        setMnemonic(data.mnemonic);
      } else {
        setError(data.error || 'Failed to export wallet');
      }
    } catch {
      setError('Network error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setPassword('');
    setMnemonic(null);
    setError('');
    setCopied(false);
    onClose();
  };

  const copyMnemonic = async () => {
    if (!mnemonic) return;
    try {
      await navigator.clipboard.writeText(mnemonic);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Export Wallet" size="md">
      {!mnemonic ? (
        <form onSubmit={handleExport} className="space-y-4">
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <div className="flex gap-3">
              <svg className="w-6 h-6 text-warning shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h4 className="font-medium text-warning">Security Warning</h4>
                <p className="text-sm text-secondary mt-1">
                  Your recovery phrase grants full access to your wallet. Never share it with anyone.
                  Store it safely and offline.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-warning text-sm">
              {error}
            </div>
          )}

          <Input
            type="password"
            label="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your account password"
            required
          />

          <ModalFooter>
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="warning" isLoading={isLoading}>
              Reveal Recovery Phrase
            </Button>
          </ModalFooter>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <div className="flex gap-3">
              <svg className="w-6 h-6 text-warning shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h4 className="font-medium text-warning">Write this down!</h4>
                <p className="text-sm text-secondary mt-1">
                  This is the only way to recover your wallet. Store it securely and never share it.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 bg-secondary/5 border border-secondary/20 rounded-lg">
            <div className="grid grid-cols-3 gap-2">
              {mnemonic.split(' ').map((word, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 bg-white px-2 py-1.5 rounded border border-secondary/20"
                >
                  <span className="text-xs text-secondary w-4">{index + 1}.</span>
                  <span className="font-mono text-sm">{word}</span>
                </div>
              ))}
            </div>
          </div>

          <ModalFooter>
            <Button variant="outline" onClick={copyMnemonic}>
              {copied ? (
                <>
                  <svg className="w-4 h-4 mr-2 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Copied!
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
            <Button onClick={handleClose}>
              Done
            </Button>
          </ModalFooter>
        </div>
      )}
    </Modal>
  );
}
