import { prisma } from '@/lib/db';
import { ExpenseStatus, VoteType } from '@/types';

export interface CreateExpenseData {
  groupId: string;
  description: string;
  amount: bigint;
  paidById: string;
  splits: {
    userId: string;
    amount: bigint;
    isPayer: boolean;
  }[];
}

// Create a new expense
export async function createExpense(data: CreateExpenseData) {
  // Verify total splits equals amount
  const totalSplits = data.splits.reduce((sum, split) => sum + split.amount, BigInt(0));
  if (totalSplits !== data.amount) {
    throw new Error('Split amounts must equal total amount');
  }

  // Set approval deadline to 2 hours from now
  const approvalDeadline = new Date();
  approvalDeadline.setHours(approvalDeadline.getHours() + 2);

  const expense = await prisma.expense.create({
    data: {
      groupId: data.groupId,
      description: data.description,
      amount: data.amount,
      paidById: data.paidById,
      approvalDeadline,
      splits: {
        create: data.splits,
      },
    },
    include: {
      paidBy: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
      splits: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      },
      votes: true,
    },
  });

  return expense;
}

// Get all expenses for a group
export async function getGroupExpenses(groupId: string, search?: string) {
  const expenses = await prisma.expense.findMany({
    where: {
      groupId,
      ...(search && {
        description: {
          contains: search,
        },
      }),
    },
    include: {
      paidBy: {
        select: {
          id: true,
          username: true,
        },
      },
      splits: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      },
      votes: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return expenses;
}

// Get a single expense by ID
export async function getExpenseById(expenseId: string) {
  return prisma.expense.findUnique({
    where: { id: expenseId },
    include: {
      group: {
        include: {
          members: true,
        },
      },
      paidBy: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
      splits: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
        },
      },
      votes: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      },
    },
  });
}

// Vote on an expense
export async function voteOnExpense(
  expenseId: string,
  userId: string,
  vote: typeof VoteType.APPROVE | typeof VoteType.REJECT
) {
  // Check if user already voted
  const existingVote = await prisma.expenseVote.findUnique({
    where: {
      expenseId_userId: {
        expenseId,
        userId,
      },
    },
  });

  if (existingVote) {
    throw new Error('Already voted on this expense');
  }

  // Get the expense with group members
  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
    include: {
      group: {
        include: {
          members: true,
        },
      },
      votes: true,
    },
  });

  if (!expense) {
    throw new Error('Expense not found');
  }

  if (expense.status !== ExpenseStatus.PENDING) {
    throw new Error('Expense is no longer pending');
  }

  // Create the vote
  const newVote = await prisma.expenseVote.create({
    data: {
      expenseId,
      userId,
      vote,
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });

  // Check if we have majority
  const totalMembers = expense.group.members.length;
  const allVotes = [...expense.votes, { vote }];
  const approveVotes = allVotes.filter((v) => v.vote === VoteType.APPROVE).length;
  const rejectVotes = allVotes.filter((v) => v.vote === VoteType.REJECT).length;

  const majorityThreshold = Math.floor(totalMembers / 2) + 1;

  let newStatus: string = expense.status;

  if (approveVotes >= majorityThreshold) {
    newStatus = ExpenseStatus.APPROVED;
  } else if (rejectVotes >= majorityThreshold) {
    newStatus = ExpenseStatus.REJECTED;
  }

  if (newStatus !== expense.status) {
    await prisma.expense.update({
      where: { id: expenseId },
      data: { status: newStatus },
    });
  }

  return {
    vote: newVote,
    expenseStatus: newStatus,
  };
}

// Get user's vote on an expense
export async function getUserVote(expenseId: string, userId: string) {
  return prisma.expenseVote.findUnique({
    where: {
      expenseId_userId: {
        expenseId,
        userId,
      },
    },
  });
}

// Auto-approve expenses past deadline
export async function autoApproveExpiredExpenses() {
  const now = new Date();

  // Find all pending expenses past their deadline without majority rejection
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

    // Only auto-approve if not majority rejected
    if (rejectVotes < majorityThreshold) {
      await prisma.expense.update({
        where: { id: expense.id },
        data: { status: ExpenseStatus.APPROVED },
      });
      results.push({ id: expense.id, status: ExpenseStatus.APPROVED });
    }
  }

  return results;
}
