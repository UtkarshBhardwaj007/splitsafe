'use client';

import React from 'react';
import Link from 'next/link';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
}

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: () => void;
  onClick?: () => void;
}

const typeIcons: Record<string, React.ReactNode> = {
  EXPENSE_ADDED: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
    </svg>
  ),
  EXPENSE_APPROVED: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  EXPENSE_REJECTED: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  VOTE_RECEIVED: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  SETTLEMENT_COMPLETED: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  ),
  MEMBER_JOINED: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
    </svg>
  ),
};

const typeColors: Record<string, string> = {
  EXPENSE_ADDED: 'bg-primary/10 text-primary',
  EXPENSE_APPROVED: 'bg-success/10 text-success',
  EXPENSE_REJECTED: 'bg-warning/10 text-warning',
  VOTE_RECEIVED: 'bg-accent/10 text-accent',
  SETTLEMENT_COMPLETED: 'bg-success/10 text-success',
  SETTLEMENT_FAILED: 'bg-warning/10 text-warning',
  MEMBER_JOINED: 'bg-primary/10 text-primary',
};

export function NotificationItem({
  notification,
  onMarkAsRead,
  onClick,
}: NotificationItemProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getLink = () => {
    const data = notification.data;
    if (!data) return null;

    if (data.expenseId && data.groupId) {
      return `/groups/${data.groupId}/expenses/${data.expenseId}`;
    }
    if (data.groupId) {
      return `/groups/${data.groupId}`;
    }
    return null;
  };

  const link = getLink();
  const icon = typeIcons[notification.type] || typeIcons.EXPENSE_ADDED;
  const colorClass = typeColors[notification.type] || 'bg-secondary/10 text-secondary';

  const handleClick = () => {
    if (!notification.read) {
      onMarkAsRead();
    }
    onClick?.();
  };

  const content = (
    <div
      className={`flex gap-3 p-4 hover:bg-secondary/5 transition-colors ${
        !notification.read ? 'bg-primary/5' : ''
      }`}
      onClick={!link ? handleClick : undefined}
    >
      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm ${!notification.read ? 'font-medium' : ''} text-primary`}>
            {notification.title}
          </p>
          {!notification.read && (
            <span className="w-2 h-2 bg-primary rounded-full shrink-0 mt-1.5"></span>
          )}
        </div>
        <p className="text-sm text-secondary line-clamp-2 mt-0.5">
          {notification.message}
        </p>
        <p className="text-xs text-secondary/70 mt-1">
          {formatDate(notification.createdAt)}
        </p>
      </div>
    </div>
  );

  if (link) {
    return (
      <Link href={link} onClick={handleClick}>
        {content}
      </Link>
    );
  }

  return content;
}
