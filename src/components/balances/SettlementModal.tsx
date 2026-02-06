'use client';

import React, { useState } from 'react';
import { Modal, ModalFooter, Button, Input } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';

interface SimplifiedDebt {
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  amount: string;
}

interface SettlementModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  debt: SimplifiedDebt;
  onSettlementComplete: () => void;
}

export function SettlementModal({
  isOpen,
  onClose,
  groupId,
  debt,
  onSettlementComplete,
}: SettlementModalProps) {
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [txHash, setTxHash] = useState<string | null>(null);
  const { showToast } = useToast();

  const formatAmount = (amt: string) => {
    const num = BigInt(amt);
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const whole = num / divisor;
    const fraction = (num % divisor).toString().padStart(decimals, '0');
    return `${whole}.${fraction.slice(0, 4)} PAS`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/groups/${groupId}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toUserId: debt.toUserId,
          amount: debt.amount,
          password,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setTxHash(data.settlement.txHash);
        showToast('Settlement completed successfully!', 'success');
      } else {
        setError(data.error || 'Settlement failed');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (txHash) {
      onSettlementComplete();
    }
    setPassword('');
    setError('');
    setTxHash(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Settle Debt" size="md">
      {!txHash ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Settlement Summary */}
          <div className="p-4 bg-primary/5 border border-primary/10 rounded-lg">
            <div className="text-center">
              <p className="text-sm text-secondary mb-2">You are paying</p>
              <p className="text-3xl font-bold text-primary mb-2">
                {formatAmount(debt.amount)}
              </p>
              <p className="text-sm text-secondary">
                to <span className="font-medium text-primary">{debt.toUsername}</span>
              </p>
            </div>
          </div>

          {/* Warning */}
          <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg">
            <div className="flex gap-3">
              <svg className="w-6 h-6 text-warning shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h4 className="font-medium text-warning">On-Chain Transaction</h4>
                <p className="text-sm text-secondary mt-1">
                  This will execute a real blockchain transfer on Paseo Asset Hub.
                  Make sure you have sufficient balance for the amount plus gas fees.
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
            helperText="Required to sign the blockchain transaction"
            required
          />

          <ModalFooter>
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="success" isLoading={isSubmitting}>
              {isSubmitting ? 'Processing...' : 'Confirm & Pay'}
            </Button>
          </ModalFooter>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Success State */}
          <div className="text-center py-4">
            <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-primary mb-2">Payment Successful!</h3>
            <p className="text-secondary">
              Your payment of {formatAmount(debt.amount)} to {debt.toUsername} has been confirmed.
            </p>
          </div>

          {/* Transaction Details */}
          <div className="p-4 bg-secondary/5 rounded-lg space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Amount</span>
              <span className="font-medium">{formatAmount(debt.amount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Recipient</span>
              <span className="font-medium">{debt.toUsername}</span>
            </div>
            <div className="text-sm">
              <span className="text-secondary">Transaction Hash</span>
              <code className="block mt-1 p-2 bg-secondary/10 rounded text-xs font-mono break-all">
                {txHash}
              </code>
            </div>
          </div>

          <ModalFooter>
            <Button onClick={handleClose}>Done</Button>
          </ModalFooter>
        </div>
      )}
    </Modal>
  );
}
