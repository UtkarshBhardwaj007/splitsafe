'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent, Badge } from '@/components/ui';

interface GroupCardProps {
  id: string;
  name: string;
  description?: string | null;
  memberCount: number;
  expenseCount: number;
  createdBy: {
    username: string;
  };
}

export function GroupCard({
  id,
  name,
  description,
  memberCount,
  expenseCount,
  createdBy,
}: GroupCardProps) {
  return (
    <Link href={`/groups/${id}`}>
      <Card hover className="h-full">
        <CardContent>
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center">
              <span className="text-accent font-bold text-lg">
                {name.charAt(0).toUpperCase()}
              </span>
            </div>
            <Badge variant="primary">{memberCount} members</Badge>
          </div>

          <h3 className="text-lg font-semibold text-primary mb-1">{name}</h3>

          {description && (
            <p className="text-secondary text-sm mb-4 line-clamp-2">
              {description}
            </p>
          )}

          <div className="flex items-center justify-between text-sm text-secondary mt-auto pt-4 border-t border-secondary/10">
            <span>Created by {createdBy.username}</span>
            <span>{expenseCount} expenses</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
