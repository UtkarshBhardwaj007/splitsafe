import { prisma } from '@/lib/db';
import { NotificationType } from '@/types';

export interface CreateNotificationData {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}

// Create a notification
export async function createNotification(data: CreateNotificationData) {
  return prisma.notification.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      data: data.data ? JSON.stringify(data.data) : null,
    },
  });
}

// Create notifications for multiple users
export async function createNotifications(
  notifications: CreateNotificationData[]
) {
  return prisma.notification.createMany({
    data: notifications.map((n) => ({
      userId: n.userId,
      type: n.type,
      title: n.title,
      message: n.message,
      data: n.data ? JSON.stringify(n.data) : null,
    })),
  });
}

// Get notifications for a user
export async function getUserNotifications(
  userId: string,
  options?: {
    limit?: number;
    unreadOnly?: boolean;
  }
) {
  return prisma.notification.findMany({
    where: {
      userId,
      ...(options?.unreadOnly && { read: false }),
    },
    orderBy: {
      createdAt: 'desc',
    },
    take: options?.limit || 50,
  });
}

// Get unread notification count
export async function getUnreadCount(userId: string) {
  return prisma.notification.count({
    where: {
      userId,
      read: false,
    },
  });
}

// Mark a notification as read
export async function markAsRead(notificationId: string, userId: string) {
  return prisma.notification.updateMany({
    where: {
      id: notificationId,
      userId,
    },
    data: {
      read: true,
    },
  });
}

// Mark all notifications as read
export async function markAllAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: {
      userId,
      read: false,
    },
    data: {
      read: true,
    },
  });
}

// Delete a notification
export async function deleteNotification(notificationId: string, userId: string) {
  return prisma.notification.deleteMany({
    where: {
      id: notificationId,
      userId,
    },
  });
}

// Notification helpers for common events

export async function notifyExpenseAdded(
  groupId: string,
  expenseId: string,
  expenseDescription: string,
  payerUsername: string,
  memberIds: string[]
) {
  const notifications = memberIds.map((userId) => ({
    userId,
    type: NotificationType.EXPENSE_ADDED,
    title: 'New Expense Added',
    message: `${payerUsername} added expense "${expenseDescription}"`,
    data: { groupId, expenseId },
  }));

  return createNotifications(notifications);
}

export async function notifyExpenseApproved(
  groupId: string,
  expenseId: string,
  expenseDescription: string,
  memberIds: string[]
) {
  const notifications = memberIds.map((userId) => ({
    userId,
    type: NotificationType.EXPENSE_APPROVED,
    title: 'Expense Approved',
    message: `Expense "${expenseDescription}" has been approved`,
    data: { groupId, expenseId },
  }));

  return createNotifications(notifications);
}

export async function notifyExpenseRejected(
  groupId: string,
  expenseId: string,
  expenseDescription: string,
  memberIds: string[]
) {
  const notifications = memberIds.map((userId) => ({
    userId,
    type: NotificationType.EXPENSE_REJECTED,
    title: 'Expense Rejected',
    message: `Expense "${expenseDescription}" has been rejected`,
    data: { groupId, expenseId },
  }));

  return createNotifications(notifications);
}

export async function notifySettlementCompleted(
  groupId: string,
  settlementId: string,
  fromUsername: string,
  toUsername: string,
  amount: string,
  memberIds: string[]
) {
  const notifications = memberIds.map((userId) => ({
    userId,
    type: NotificationType.SETTLEMENT_COMPLETED,
    title: 'Settlement Completed',
    message: `${fromUsername} paid ${amount} to ${toUsername}`,
    data: { groupId, settlementId },
  }));

  return createNotifications(notifications);
}

export async function notifyMemberJoined(
  groupId: string,
  groupName: string,
  newMemberUsername: string,
  memberIds: string[]
) {
  const notifications = memberIds.map((userId) => ({
    userId,
    type: NotificationType.MEMBER_JOINED,
    title: 'New Member Joined',
    message: `${newMemberUsername} joined ${groupName}`,
    data: { groupId },
  }));

  return createNotifications(notifications);
}
