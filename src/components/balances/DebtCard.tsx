'use client';

import React from 'react';
import { Card, CardContent, Button } from '@/components/ui';

interface DebtCardProps {
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  amount: string;
  currentUserId: string;
  onSettle?: () => void;
  isSettling?: boolean;
}

export function DebtCard({
  fromUserId,
  fromUsername,
  toUserId,
  toUsername,
  amount,
  currentUserId,
  onSettle,
  isSettling,
}: DebtCardProps) {
  const formatAmount = (amt: string) => {
    const num = BigInt(amt);
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const whole = num / divisor;
    const fraction = (num % divisor).toString().padStart(decimals, '0');
    return `${whole}.${fraction.slice(0, 4)} PAS`;
  };

  const isCurrentUserDebtor = fromUserId === currentUserId;
  const isCurrentUserCreditor = toUserId === currentUserId;

  return (
    <Card className={`${isCurrentUserDebtor ? 'border-warning/30' : isCurrentUserCreditor ? 'border-success/30' : ''}`}>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* From User (Debtor) */}
            <div className="flex items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCurrentUserDebtor ? 'bg-warning/10' : 'bg-secondary/10'}`}>
                <span className={`font-medium ${isCurrentUserDebtor ? 'text-warning' : 'text-secondary'}`}>
                  {fromUsername.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className={`font-medium ${isCurrentUserDebtor ? 'text-warning' : 'text-primary'}`}>
                  {isCurrentUserDebtor ? 'You' : fromUsername}
                </p>
                <p className="text-xs text-secondary">owes</p>
              </div>
            </div>

            {/* Arrow */}
            <svg className="w-6 h-6 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>

            {/* To User (Creditor) */}
            <div className="flex items-center gap-2">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCurrentUserCreditor ? 'bg-success/10' : 'bg-secondary/10'}`}>
                <span className={`font-medium ${isCurrentUserCreditor ? 'text-success' : 'text-secondary'}`}>
                  {toUsername.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className={`font-medium ${isCurrentUserCreditor ? 'text-success' : 'text-primary'}`}>
                  {isCurrentUserCreditor ? 'You' : toUsername}
                </p>
                <p className="text-xs text-secondary">gets</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <p className="text-xl font-bold text-primary">
              {formatAmount(amount)}
            </p>
            {isCurrentUserDebtor && onSettle && (
              <Button
                variant="success"
                size="sm"
                onClick={onSettle}
                isLoading={isSettling}
              >
                Settle
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
