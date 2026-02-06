import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { ExpenseStatus, VoteType } from '@/types';

// This endpoint can be called by a cron job (e.g., Vercel Cron)
// GET /api/cron/auto-approve

export async function GET(request: NextRequest) {
  // Optional: Add authorization check for cron jobs
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  // If CRON_SECRET is set, verify the authorization
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const now = new Date();

    // Find all pending expenses past their deadline
    const expiredExpenses = await prisma.expense.findMany({
      where: {
        status: ExpenseStatus.PENDING,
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

    const results = [];

    for (const expense of expiredExpenses) {
      const totalMembers = expense.group.members.length;
      const rejectVotes = expense.votes.filter((v) => v.vote === VoteType.REJECT).length;
      const majorityThreshold = Math.floor(totalMembers / 2) + 1;

      let newStatus: string;
      let notificationType: string;
      let notificationTitle: string;
      let notificationMessage: string;

      // Auto-approve if not majority rejected
      if (rejectVotes < majorityThreshold) {
        newStatus = ExpenseStatus.APPROVED;
        notificationType = 'EXPENSE_APPROVED';
        notificationTitle = 'Expense Auto-Approved';
        notificationMessage = `Expense "${expense.description}" was auto-approved after the deadline`;
      } else {
        newStatus = ExpenseStatus.REJECTED;
        notificationType = 'EXPENSE_REJECTED';
        notificationTitle = 'Expense Rejected';
        notificationMessage = `Expense "${expense.description}" was rejected by majority vote`;
      }

      // Update expense status
      await prisma.expense.update({
        where: { id: expense.id },
        data: { status: newStatus },
      });

      // Create notifications for group members
      const notifications = expense.group.members.map((member) => ({
        userId: member.userId,
        type: notificationType,
        title: notificationTitle,
        message: notificationMessage,
        data: JSON.stringify({
          expenseId: expense.id,
          groupId: expense.groupId,
        }),
      }));

      await prisma.notification.createMany({
        data: notifications,
      });

      results.push({
        expenseId: expense.id,
        description: expense.description,
        status: newStatus,
      });
    }

    return NextResponse.json({
      success: true,
      processed: results.length,
      results,
    });
  } catch (error) {
    console.error('Auto-approve error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
