'use client';

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, Button, Input } from '@/components/ui';

interface Member {
  id: string;
  username: string;
}

interface Split {
  userId: string;
  amount: string;
}

interface AddExpenseFormProps {
  members: Member[];
  onSubmit: (data: {
    description: string;
    amount: string;
    splits: Split[];
  }) => Promise<void>;
  isSubmitting: boolean;
}

export function AddExpenseForm({ members, onSubmit, isSubmitting }: AddExpenseFormProps) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [splitType, setSplitType] = useState<'equal' | 'custom'>('equal');
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});
  const [selectedMembers, setSelectedMembers] = useState<Set<string>>(new Set(members.map((m) => m.id)));
  const [error, setError] = useState('');

  const parseAmountToPlanck = (amountStr: string): bigint => {
    const decimals = 12;
    const [whole, fraction = ''] = amountStr.split('.');
    const paddedFraction = fraction.slice(0, decimals).padEnd(decimals, '0');
    return BigInt(whole || '0') * BigInt(10 ** decimals) + BigInt(paddedFraction);
  };

  const calculateEqualSplit = (): Split[] => {
    if (!amount || selectedMembers.size === 0) return [];

    const totalPlanck = parseAmountToPlanck(amount);
    const splitCount = BigInt(selectedMembers.size);
    const baseAmount = totalPlanck / splitCount;
    const remainder = totalPlanck % splitCount;

    const splits: Split[] = [];
    let remainderCount = 0;

    selectedMembers.forEach((userId) => {
      let splitAmount = baseAmount;
      if (BigInt(remainderCount) < remainder) {
        splitAmount += BigInt(1);
        remainderCount++;
      }
      splits.push({
        userId,
        amount: splitAmount.toString(),
      });
    });

    return splits;
  };

  const toggleMember = (memberId: string) => {
    const newSelected = new Set(selectedMembers);
    if (newSelected.has(memberId)) {
      if (newSelected.size > 1) {
        newSelected.delete(memberId);
      }
    } else {
      newSelected.add(memberId);
    }
    setSelectedMembers(newSelected);
  };

  const handleCustomSplitChange = (userId: string, value: string) => {
    setCustomSplits((prev) => ({
      ...prev,
      [userId]: value,
    }));
  };

  const validateCustomSplits = (): boolean => {
    if (splitType !== 'custom') return true;

    let total = BigInt(0);
    for (const userId of selectedMembers) {
      const splitAmount = customSplits[userId];
      if (!splitAmount) return false;
      total += parseAmountToPlanck(splitAmount);
    }

    const expectedTotal = parseAmountToPlanck(amount);
    return total === expectedTotal;
  };

  const getCustomSplits = (): Split[] => {
    return Array.from(selectedMembers).map((userId) => ({
      userId,
      amount: parseAmountToPlanck(customSplits[userId] || '0').toString(),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!description.trim()) {
      setError('Description is required');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setError('Amount must be greater than 0');
      return;
    }

    if (splitType === 'custom' && !validateCustomSplits()) {
      setError('Custom splits must equal the total amount');
      return;
    }

    const splits = splitType === 'equal' ? calculateEqualSplit() : getCustomSplits();

    await onSubmit({
      description: description.trim(),
      amount: parseAmountToPlanck(amount).toString(),
      splits,
    });
  };

  const formatPlanckToDisplay = (planck: bigint): string => {
    const decimals = 12;
    const divisor = BigInt(10 ** decimals);
    const whole = planck / divisor;
    const fraction = (planck % divisor).toString().padStart(decimals, '0');
    return `${whole}.${fraction.slice(0, 4)}`;
  };

  const equalSplitPreview = amount && selectedMembers.size > 0
    ? formatPlanckToDisplay(parseAmountToPlanck(amount) / BigInt(selectedMembers.size))
    : '0';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-warning text-sm">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Expense Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What was this expense for?"
            required
            maxLength={200}
          />

          <Input
            type="number"
            label="Amount (PAS)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            step="0.0001"
            min="0"
            required
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Split Type</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <button
              type="button"
              onClick={() => setSplitType('equal')}
              className={`flex-1 p-4 rounded-lg border-2 transition-colors ${
                splitType === 'equal'
                  ? 'border-primary bg-primary/5'
                  : 'border-secondary/30 hover:border-secondary'
              }`}
            >
              <div className="text-center">
                <svg className={`w-6 h-6 mx-auto mb-2 ${splitType === 'equal' ? 'text-primary' : 'text-secondary'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <p className={`font-medium ${splitType === 'equal' ? 'text-primary' : 'text-secondary'}`}>
                  Equal Split
                </p>
                <p className="text-xs text-secondary mt-1">
                  Divide equally among selected members
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSplitType('custom')}
              className={`flex-1 p-4 rounded-lg border-2 transition-colors ${
                splitType === 'custom'
                  ? 'border-primary bg-primary/5'
                  : 'border-secondary/30 hover:border-secondary'
              }`}
            >
              <div className="text-center">
                <svg className={`w-6 h-6 mx-auto mb-2 ${splitType === 'custom' ? 'text-primary' : 'text-secondary'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <p className={`font-medium ${splitType === 'custom' ? 'text-primary' : 'text-secondary'}`}>
                  Custom Split
                </p>
                <p className="text-xs text-secondary mt-1">
                  Set custom amounts per member
                </p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {splitType === 'equal' ? 'Select Members' : 'Custom Amounts'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {members.map((member) => (
              <div
                key={member.id}
                className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                  selectedMembers.has(member.id)
                    ? 'border-primary/30 bg-primary/5'
                    : 'border-secondary/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  {splitType === 'equal' && (
                    <input
                      type="checkbox"
                      checked={selectedMembers.has(member.id)}
                      onChange={() => toggleMember(member.id)}
                      className="w-5 h-5 rounded border-secondary/30 text-primary focus:ring-primary"
                    />
                  )}
                  <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center">
                    <span className="text-accent font-medium text-sm">
                      {member.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <span className="font-medium">{member.username}</span>
                </div>

                {splitType === 'equal' && selectedMembers.has(member.id) && amount && (
                  <span className="text-sm text-secondary">
                    {equalSplitPreview} PAS
                  </span>
                )}

                {splitType === 'custom' && (
                  <Input
                    type="number"
                    value={customSplits[member.id] || ''}
                    onChange={(e) => handleCustomSplitChange(member.id, e.target.value)}
                    placeholder="0.00"
                    step="0.0001"
                    min="0"
                    className="w-32 text-right"
                  />
                )}
              </div>
            ))}
          </div>

          {splitType === 'custom' && (
            <div className="mt-4 p-3 bg-secondary/5 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-secondary">Total split:</span>
                <span className={validateCustomSplits() ? 'text-success' : 'text-warning'}>
                  {formatPlanckToDisplay(
                    Array.from(selectedMembers).reduce(
                      (sum, userId) => sum + parseAmountToPlanck(customSplits[userId] || '0'),
                      BigInt(0)
                    )
                  )} / {amount || '0'} PAS
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-4">
        <Button type="submit" isLoading={isSubmitting}>
          Add Expense
        </Button>
      </div>
    </form>
  );
}
