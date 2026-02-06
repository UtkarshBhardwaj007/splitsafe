'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button, Input, Spinner } from '@/components/ui';
import { ExpenseCard } from '@/components/expenses';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';

interface Expense {
  id: string;
  description: string;
  amount: string;
  paidBy: { id: string; username: string };
  status: string;
  approvalDeadline: string;
  createdAt: string;
  votes: { userId: string; vote: string }[];
  voteCount: number;
  approveCount: number;
  rejectCount: number;
}

export default function ExpensesPage() {
  const params = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [votingExpenseId, setVotingExpenseId] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    try {
      const url = searchQuery
        ? `/api/groups/${params.id}/expenses?search=${encodeURIComponent(searchQuery)}`
        : `/api/groups/${params.id}/expenses`;

      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        setExpenses(data.expenses);
      }
    } catch (error) {
      console.error('Failed to fetch expenses:', error);
    } finally {
      setIsLoading(false);
    }
  }, [params.id, searchQuery]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchExpenses();
    }, 300);

    return () => clearTimeout(debounce);
  }, [fetchExpenses]);

  const handleVote = async (expenseId: string, vote: 'APPROVE' | 'REJECT') => {
    setVotingExpenseId(expenseId);

    try {
      const response = await fetch(`/api/groups/${params.id}/expenses/${expenseId}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vote }),
      });

      const data = await response.json();

      if (data.success) {
        showToast(`Vote recorded: ${vote.toLowerCase()}`, 'success');
        // Update the expense in the list
        setExpenses((prev) =>
          prev.map((exp) =>
            exp.id === expenseId
              ? {
                  ...exp,
                  status: data.expenseStatus,
                  votes: [...exp.votes, { userId: user!.id, vote }],
                  voteCount: exp.voteCount + 1,
                  approveCount: vote === 'APPROVE' ? exp.approveCount + 1 : exp.approveCount,
                  rejectCount: vote === 'REJECT' ? exp.rejectCount + 1 : exp.rejectCount,
                }
              : exp
          )
        );
      } else {
        showToast(data.error || 'Failed to vote', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    } finally {
      setVotingExpenseId(null);
    }
  };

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
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">Expenses</h1>
          </div>
        </div>
        <Link href={`/groups/${params.id}/expenses/new`}>
          <Button>
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add Expense
          </Button>
        </Link>
      </div>

      {/* Search */}
      <div className="mb-6">
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search expenses..."
          leftIcon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          }
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Spinner size="lg" className="text-primary" />
        </div>
      ) : expenses.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-primary mb-2">
            {searchQuery ? 'No expenses found' : 'No expenses yet'}
          </h2>
          <p className="text-secondary mb-6">
            {searchQuery
              ? 'Try a different search term'
              : 'Add your first expense to start tracking'}
          </p>
          {!searchQuery && (
            <Link href={`/groups/${params.id}/expenses/new`}>
              <Button>Add first expense</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {expenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              id={expense.id}
              groupId={params.id as string}
              description={expense.description}
              amount={expense.amount}
              paidBy={expense.paidBy}
              status={expense.status}
              approvalDeadline={expense.approvalDeadline}
              createdAt={expense.createdAt}
              voteCount={expense.voteCount}
              approveCount={expense.approveCount}
              rejectCount={expense.rejectCount}
              currentUserId={user?.id || ''}
              userVote={expense.votes.find((v) => v.userId === user?.id)?.vote}
              onVote={(vote) => handleVote(expense.id, vote)}
              isVoting={votingExpenseId === expense.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
