'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, Button, Spinner } from '@/components/ui';
import { BalanceOverview, DebtCard } from '@/components/balances';
import { SettlementModal } from '@/components/balances/SettlementModal';
import { useAuth } from '@/context/AuthContext';

interface Balance {
  userId: string;
  username: string;
  netBalance: string;
}

interface SimplifiedDebt {
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  amount: string;
}

export default function BalancesPage() {
  const params = useParams();
  const { user } = useAuth();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [debts, setDebts] = useState<SimplifiedDebt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDebt, setSelectedDebt] = useState<SimplifiedDebt | null>(null);
  const [groupName, setGroupName] = useState('');

  const fetchBalances = useCallback(async () => {
    try {
      const [balanceResponse, groupResponse] = await Promise.all([
        fetch(`/api/groups/${params.id}/balances`),
        fetch(`/api/groups/${params.id}`),
      ]);

      const balanceData = await balanceResponse.json();
      const groupData = await groupResponse.json();

      if (balanceData.success) {
        setBalances(balanceData.balances);
        setDebts(balanceData.simplifiedDebts);
      }

      if (groupData.success) {
        setGroupName(groupData.group.name);
      }
    } catch (error) {
      console.error('Failed to fetch balances:', error);
    } finally {
      setIsLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  const handleSettleClick = (debt: SimplifiedDebt) => {
    setSelectedDebt(debt);
  };

  const handleSettlementComplete = () => {
    setSelectedDebt(null);
    fetchBalances(); // Refresh balances after settlement
  };

  const userDebts = debts.filter((d) => d.fromUserId === user?.id);
  const userCredits = debts.filter((d) => d.toUserId === user?.id);
  const otherDebts = debts.filter(
    (d) => d.fromUserId !== user?.id && d.toUserId !== user?.id
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href={`/groups/${params.id}`} className="text-secondary hover:text-primary">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">Balances</h1>
          </div>
          <p className="text-secondary">{groupName}</p>
        </div>
        <Button variant="ghost" onClick={() => fetchBalances()}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </Button>
      </div>

      <div className="space-y-6">
        {/* Balance Overview */}
        <BalanceOverview balances={balances} currentUserId={user?.id || ''} />

        {/* Simplified Debts */}
        {debts.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-primary mb-2">All Settled Up!</h2>
              <p className="text-secondary">
                Everyone in this group is even. No payments needed.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Your Debts */}
            {userDebts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-warning">You Owe</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {userDebts.map((debt, index) => (
                    <DebtCard
                      key={`${debt.fromUserId}-${debt.toUserId}-${index}`}
                      {...debt}
                      currentUserId={user?.id || ''}
                      onSettle={() => handleSettleClick(debt)}
                    />
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Owed to You */}
            {userCredits.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-success">Owed to You</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {userCredits.map((debt, index) => (
                    <DebtCard
                      key={`${debt.fromUserId}-${debt.toUserId}-${index}`}
                      {...debt}
                      currentUserId={user?.id || ''}
                    />
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Other Debts */}
            {otherDebts.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Other Balances</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {otherDebts.map((debt, index) => (
                    <DebtCard
                      key={`${debt.fromUserId}-${debt.toUserId}-${index}`}
                      {...debt}
                      currentUserId={user?.id || ''}
                    />
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Settlement Modal */}
      {selectedDebt && (
        <SettlementModal
          isOpen={!!selectedDebt}
          onClose={() => setSelectedDebt(null)}
          groupId={params.id as string}
          debt={selectedDebt}
          onSettlementComplete={handleSettlementComplete}
        />
      )}
    </div>
  );
}
