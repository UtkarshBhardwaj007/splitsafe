/**
 * Auto-Approval Cron Script
 *
 * This script should be run periodically (e.g., every 5 minutes) to:
 * 1. Find all pending expenses past their approval deadline
 * 2. Auto-approve those without majority rejection
 *
 * Run with: npx ts-node scripts/auto-approve-cron.ts
 *
 * For production, consider using:
 * - Vercel Cron Jobs
 * - AWS Lambda + CloudWatch Events
 * - Node.js cron library
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const EXPENSE_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

const VOTE_TYPE = {
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
} as const;

async function autoApproveExpiredExpenses() {
  console.log('Starting auto-approval check...');
  const now = new Date();

  // Find all pending expenses past their deadline
  const expiredExpenses = await prisma.expense.findMany({
    where: {
      status: EXPENSE_STATUS.PENDING,
      approvalDeadline: {
        lt: now,
      },
    },
    include: {
      group: {
        include: {
          members: true,
        },
      },
      votes: true,
    },
  });

  console.log(`Found ${expiredExpenses.length} expired expenses`);

  let approvedCount = 0;

  for (const expense of expiredExpenses) {
    const totalMembers = expense.group.members.length;
    const rejectVotes = expense.votes.filter((v) => v.vote === VOTE_TYPE.REJECT).length;
    const majorityThreshold = Math.floor(totalMembers / 2) + 1;

    // Auto-approve if not majority rejected
    if (rejectVotes < majorityThreshold) {
      await prisma.expense.update({
        where: { id: expense.id },
        data: { status: EXPENSE_STATUS.APPROVED },
      });

      console.log(`Auto-approved expense ${expense.id}: ${expense.description}`);
      approvedCount++;

      // Create notifications for group members
      const notifications = expense.group.members.map((member) => ({
        userId: member.userId,
        type: 'EXPENSE_APPROVED',
        title: 'Expense Auto-Approved',
        message: `Expense "${expense.description}" was auto-approved after the deadline`,
        data: JSON.stringify({
          expenseId: expense.id,
          groupId: expense.groupId,
        }),
      }));

      await prisma.notification.createMany({
        data: notifications,
      });
    } else {
      // If majority rejected, mark as rejected
      await prisma.expense.update({
        where: { id: expense.id },
        data: { status: EXPENSE_STATUS.REJECTED },
      });

      console.log(`Expense ${expense.id} rejected due to majority votes`);

      // Create notifications for group members
      const notifications = expense.group.members.map((member) => ({
        userId: member.userId,
        type: 'EXPENSE_REJECTED',
        title: 'Expense Rejected',
        message: `Expense "${expense.description}" was rejected by majority vote`,
        data: JSON.stringify({
          expenseId: expense.id,
          groupId: expense.groupId,
        }),
      }));

      await prisma.notification.createMany({
        data: notifications,
      });
    }
  }

  console.log(`Auto-approval complete. ${approvedCount} expenses approved.`);
}

// Run the function
autoApproveExpiredExpenses()
  .then(() => {
    console.log('Done');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
