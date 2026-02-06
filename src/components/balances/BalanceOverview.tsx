'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui';

interface Balance {
  userId: string;
  username: string;
  netBalance: string;
}

interface BalanceOverviewProps {
  balances: Balance[];
  currentUserId: string;
}

export function BalanceOverview({ balances, currentUserId }: BalanceOverviewProps) {
  const formatAmount = (amt: string) => {
    const num = BigInt(amt);
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const isNegative = num < BigInt(0);
    const absNum = isNegative ? -num : num;
    const whole = absNum / divisor;
    const fraction = (absNum % divisor).toString().padStart(decimals, '0');
    const sign = isNegative ? '-' : '+';
    return `${sign}${whole}.${fraction.slice(0, 4)} PAS`;
  };

  const getBalanceColor = (balance: string) => {
    const num = BigInt(balance);
    if (num > BigInt(0)) return 'text-success';
    if (num < BigInt(0)) return 'text-warning';
    return 'text-secondary';
  };

  const getBackgroundColor = (balance: string) => {
    const num = BigInt(balance);
    if (num > BigInt(0)) return 'bg-success/5 border-success/20';
    if (num < BigInt(0)) return 'bg-warning/5 border-warning/20';
    return 'bg-secondary/5 border-secondary/20';
  };

  // Sort balances: current user first, then by absolute balance descending
  const sortedBalances = [...balances].sort((a, b) => {
    if (a.userId === currentUserId) return -1;
    if (b.userId === currentUserId) return 1;

    const absA = BigInt(a.netBalance) < BigInt(0) ? -BigInt(a.netBalance) : BigInt(a.netBalance);
    const absB = BigInt(b.netBalance) < BigInt(0) ? -BigInt(b.netBalance) : BigInt(b.netBalance);

    if (absB > absA) return 1;
    if (absB < absA) return -1;
    return 0;
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Balance Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedBalances.map((balance) => {
            const isCurrentUser = balance.userId === currentUserId;
            const isZero = BigInt(balance.netBalance) === BigInt(0);

            return (
              <div
                key={balance.userId}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  isCurrentUser ? 'ring-2 ring-primary/20 ' : ''
                }${getBackgroundColor(balance.netBalance)}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    BigInt(balance.netBalance) > BigInt(0)
                      ? 'bg-success/10'
                      : BigInt(balance.netBalance) < BigInt(0)
                      ? 'bg-warning/10'
                      : 'bg-secondary/10'
                  }`}>
                    <span className={`font-medium ${getBalanceColor(balance.netBalance)}`}>
                      {balance.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-primary">
                      {isCurrentUser ? 'You' : balance.username}
                    </p>
                    <p className="text-xs text-secondary">
                      {isZero
                        ? 'All settled up'
                        : BigInt(balance.netBalance) > BigInt(0)
                        ? 'Is owed money'
                        : 'Owes money'}
                    </p>
                  </div>
                </div>
                <p className={`text-lg font-bold ${getBalanceColor(balance.netBalance)}`}>
                  {formatAmount(balance.netBalance)}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
