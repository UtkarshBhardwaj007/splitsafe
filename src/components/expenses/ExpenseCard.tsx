'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent, Badge, Button } from '@/components/ui';

interface ExpenseCardProps {
  id: string;
  groupId: string;
  description: string;
  amount: string;
  paidBy: { id: string; username: string };
  status: string;
  approvalDeadline: string;
  createdAt: string;
  voteCount: number;
  approveCount: number;
  rejectCount: number;
  currentUserId: string;
  userVote?: string | null;
  onVote?: (vote: 'APPROVE' | 'REJECT') => void;
  isVoting?: boolean;
}

export function ExpenseCard({
  id,
  groupId,
  description,
  amount,
  paidBy,
  status,
  approvalDeadline,
  createdAt,
  approveCount,
  rejectCount,
  currentUserId,
  userVote,
  onVote,
  isVoting,
}: ExpenseCardProps) {
  const formatAmount = (amt: string) => {
    const num = BigInt(amt);
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const whole = num / divisor;
    const fraction = (num % divisor).toString().padStart(decimals, '0');
    return `${whole}.${fraction.slice(0, 4)} PAS`;
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="success">Approved</Badge>;
      case 'REJECTED':
        return <Badge variant="warning">Rejected</Badge>;
      default:
        return <Badge variant="primary">Pending</Badge>;
    }
  };

  const isDeadlinePassed = new Date(approvalDeadline) < new Date();
  const canVote = status === 'PENDING' && !userVote && !isDeadlinePassed;
  const isPayer = paidBy.id === currentUserId;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent>
        <div className="flex items-start justify-between mb-4">
          <div>
            <Link
              href={`/groups/${groupId}/expenses/${id}`}
              className="font-semibold text-primary hover:text-primary-dark"
            >
              {description}
            </Link>
            <p className="text-sm text-secondary mt-1">
              Paid by {isPayer ? 'you' : paidBy.username}
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold text-lg text-primary">{formatAmount(amount)}</p>
            {getStatusBadge()}
          </div>
        </div>

        {/* Voting Section */}
        {status === 'PENDING' && (
          <div className="border-t border-secondary/10 pt-4 mt-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-secondary">
                Votes: {approveCount} approve, {rejectCount} reject
              </span>
              {!isDeadlinePassed && (
                <span className="text-xs text-secondary">
                  Deadline: {formatDate(approvalDeadline)}
                </span>
              )}
            </div>

            {canVote ? (
              <div className="flex gap-2">
                <Button
                  variant="success"
                  size="sm"
                  className="flex-1"
                  onClick={() => onVote?.('APPROVE')}
                  disabled={isVoting}
                  isLoading={isVoting}
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Approve
                </Button>
                <Button
                  variant="warning"
                  size="sm"
                  className="flex-1"
                  onClick={() => onVote?.('REJECT')}
                  disabled={isVoting}
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Reject
                </Button>
              </div>
            ) : userVote ? (
              <p className="text-sm text-secondary text-center">
                You voted: <span className={userVote === 'APPROVE' ? 'text-success' : 'text-warning'}>{userVote.toLowerCase()}</span>
              </p>
            ) : isDeadlinePassed ? (
              <p className="text-sm text-secondary text-center">
                Voting deadline has passed
              </p>
            ) : null}
          </div>
        )}

        <div className="text-xs text-secondary mt-4">
          Added on {formatDate(createdAt)}
        </div>
      </CardContent>
    </Card>
  );
}
