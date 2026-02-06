'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Spinner } from '@/components/ui';
import { AddExpenseForm } from '@/components/expenses';
import { useToast } from '@/components/ui/Toast';

interface Member {
  id: string;
  username: string;
}

export default function NewExpensePage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchGroup = useCallback(async () => {
    try {
      const response = await fetch(`/api/groups/${params.id}`);
      const data = await response.json();
      if (data.success) {
        setMembers(data.group.members);
      } else {
        router.push('/groups');
      }
    } catch {
      router.push('/groups');
    } finally {
      setIsLoading(false);
    }
  }, [params.id, router]);

  useEffect(() => {
    fetchGroup();
  }, [fetchGroup]);

  const handleSubmit = async (data: {
    description: string;
    amount: string;
    splits: { userId: string; amount: string }[];
  }) => {
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/groups/${params.id}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        showToast('Expense added successfully', 'success');
        router.push(`/groups/${params.id}/expenses`);
      } else {
        showToast(result.error || 'Failed to add expense', 'error');
      }
    } catch {
      showToast('Network error', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Link href={`/groups/${params.id}/expenses`} className="text-secondary hover:text-primary">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold text-primary">Add Expense</h1>
        </div>
        <p className="text-secondary">
          Record a new expense and split it with group members
        </p>
      </div>

      <AddExpenseForm
        members={members}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
