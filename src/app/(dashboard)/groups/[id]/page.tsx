'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Spinner } from '@/components/ui';
import { AddMemberModal } from '@/components/groups';
import { useAuth } from '@/context/AuthContext';

interface Member {
  id: string;
  username: string;
  email: string;
  walletAddress?: string;
  joinedAt: string;
}

interface Expense {
  id: string;
  description: string;
  amount: string;
  paidBy: { id: string; username: string };
  status: string;
  approvalDeadline: string;
  createdAt: string;
  voteCount: number;
  approveCount: number;
  rejectCount: number;
}

interface Group {
  id: string;
  name: string;
  description: string | null;
  createdById: string;
  createdBy: { username: string };
  members: Member[];
  expenses: Expense[];
}

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  const fetchGroup = useCallback(async () => {
    try {
      const response = await fetch(`/api/groups/${params.id}`);
      const data = await response.json();
      if (data.success) {
        setGroup(data.group);
      } else {
        router.push('/groups');
      }
    } catch (error) {
      console.error('Failed to fetch group:', error);
      router.push('/groups');
    } finally {
      setIsLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    fetchGroup();
  }, [fetchGroup]);

  const handleMemberAdded = (member: { id: string; username: string; email: string }) => {
    if (group) {
      setGroup({
        ...group,
        members: [
          ...group.members,
          { ...member, joinedAt: new Date().toISOString() },
        ],
      });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) return;

    try {
      const response = await fetch(`/api/groups/${params.id}/members?userId=${memberId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success && group) {
        setGroup({
          ...group,
          members: group.members.filter((m) => m.id !== memberId),
        });
      }
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  const formatAmount = (amount: string) => {
    const num = BigInt(amount);
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const whole = num / divisor;
    const fraction = (num % divisor).toString().padStart(decimals, '0');
    return `${whole}.${fraction.slice(0, 4)} PAS`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="success">Approved</Badge>;
      case 'REJECTED':
        return <Badge variant="warning">Rejected</Badge>;
      default:
        return <Badge variant="primary">Pending</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  if (!group) return null;

  const isCreator = user?.id === group.createdById;

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href="/groups" className="text-secondary hover:text-primary">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-primary">{group.name}</h1>
          </div>
          {group.description && (
            <p className="text-secondary">{group.description}</p>
          )}
        </div>
        <Link href={`/groups/${group.id}/expenses/new`}>
          <Button>
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add Expense
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Balances Preview */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Balances</CardTitle>
                <Link href={`/groups/${group.id}/balances`}>
                  <Button variant="ghost" size="sm">
                    View all
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center py-4 text-secondary">
                <p>View who owes what and settle debts</p>
                <Link href={`/groups/${group.id}/balances`}>
                  <Button variant="outline" size="sm" className="mt-2">
                    View Balances
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Recent Expenses */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Expenses</CardTitle>
                <Link href={`/groups/${group.id}/expenses`}>
                  <Button variant="ghost" size="sm">
                    View all
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {group.expenses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-secondary mb-4">No expenses yet</p>
                  <Link href={`/groups/${group.id}/expenses/new`}>
                    <Button size="sm">Add first expense</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {group.expenses.map((expense) => (
                    <Link
                      key={expense.id}
                      href={`/groups/${group.id}/expenses/${expense.id}`}
                      className="block"
                    >
                      <div className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/5 transition-colors">
                        <div>
                          <p className="font-medium text-primary">{expense.description}</p>
                          <p className="text-sm text-secondary">
                            Paid by {expense.paidBy.username}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-primary">
                            {formatAmount(expense.amount)}
                          </p>
                          {getStatusBadge(expense.status)}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Members */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Members ({group.members.length})</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setShowAddMemberModal(true)}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {group.members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center">
                        <span className="text-accent font-medium text-sm">
                          {member.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-primary text-sm">
                          {member.username}
                          {member.id === group.createdById && (
                            <span className="ml-2 text-xs text-secondary">(creator)</span>
                          )}
                        </p>
                        {member.walletAddress && (
                          <p className="text-xs text-secondary font-mono">
                            {member.walletAddress.slice(0, 6)}...{member.walletAddress.slice(-4)}
                          </p>
                        )}
                      </div>
                    </div>
                    {isCreator && member.id !== group.createdById && (
                      <button
                        onClick={() => handleRemoveMember(member.id)}
                        className="p-1 text-secondary hover:text-warning"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Group Info */}
          <Card>
            <CardHeader>
              <CardTitle>Group Info</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-secondary">Created by</span>
                  <span className="font-medium">{group.createdBy.username}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">Members</span>
                  <span className="font-medium">{group.members.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-secondary">Expenses</span>
                  <span className="font-medium">{group.expenses.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AddMemberModal
        isOpen={showAddMemberModal}
        onClose={() => setShowAddMemberModal(false)}
        groupId={group.id}
        existingMemberIds={group.members.map((m) => m.id)}
        onMemberAdded={handleMemberAdded}
      />
    </div>
  );
}
