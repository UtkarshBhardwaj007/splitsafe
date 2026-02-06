import { Heap } from 'heap-js';
import { prisma } from '@/lib/db';
import { ExpenseStatus } from '@/types';

export interface UserBalance {
  userId: string;
  username: string;
  netBalance: bigint; // Positive = is owed money, Negative = owes money
}

export interface SimplifiedDebt {
  fromUserId: string;
  fromUsername: string;
  toUserId: string;
  toUsername: string;
  amount: bigint;
}

// Calculate net balance for each user in a group
export async function calculateGroupBalances(groupId: string): Promise<UserBalance[]> {
  // Get all approved expenses in the group
  const expenses = await prisma.expense.findMany({
    where: {
      groupId,
      status: ExpenseStatus.APPROVED,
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
    },
  });

  // Get all confirmed settlements
  const settlements = await prisma.settlement.findMany({
    where: {
      groupId,
      status: 'CONFIRMED',
    },
  });

  // Calculate net balance for each user
  const balances = new Map<string, { username: string; balance: bigint }>();

  // Initialize balances for all group members
  const groupMembers = await prisma.groupMember.findMany({
    where: { groupId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });

  for (const member of groupMembers) {
    balances.set(member.user.id, { username: member.user.username, balance: BigInt(0) });
  }

  // Process expenses
  for (const expense of expenses) {
    // The payer is owed the total amount
    const payerBalance = balances.get(expense.paidById);
    if (payerBalance) {
      payerBalance.balance += expense.amount;
    }

    // Each split reduces the user's balance (they owe money)
    for (const split of expense.splits) {
      const userBalance = balances.get(split.userId);
      if (userBalance) {
        userBalance.balance -= split.amount;
      }
    }
  }

  // Process confirmed settlements
  for (const settlement of settlements) {
    // From user paid, so they owe less
    const fromBalance = balances.get(settlement.fromUserId);
    if (fromBalance) {
      fromBalance.balance += settlement.amount;
    }

    // To user received, so they are owed less
    const toBalance = balances.get(settlement.toUserId);
    if (toBalance) {
      toBalance.balance -= settlement.amount;
    }
  }

  // Convert to array
  return Array.from(balances.entries()).map(([userId, data]) => ({
    userId,
    username: data.username,
    netBalance: data.balance,
  }));
}

// Simplify debts using greedy heap algorithm
export function simplifyDebts(balances: UserBalance[]): SimplifiedDebt[] {
  const debts: SimplifiedDebt[] = [];

  // Separate into creditors (positive balance, owed money) and debtors (negative balance, owe money)
  interface HeapItem {
    userId: string;
    username: string;
    amount: bigint;
  }

  // Custom comparator for max heap (largest amounts first)
  const comparator = (a: HeapItem, b: HeapItem) => {
    if (a.amount > b.amount) return -1;
    if (a.amount < b.amount) return 1;
    return 0;
  };

  const creditors = new Heap<HeapItem>(comparator);
  const debtors = new Heap<HeapItem>(comparator);

  for (const balance of balances) {
    if (balance.netBalance > BigInt(0)) {
      // This user is owed money
      creditors.push({
        userId: balance.userId,
        username: balance.username,
        amount: balance.netBalance,
      });
    } else if (balance.netBalance < BigInt(0)) {
      // This user owes money
      debtors.push({
        userId: balance.userId,
        username: balance.username,
        amount: -balance.netBalance, // Make positive for comparison
      });
    }
  }

  // Match debtors with creditors
  while (!creditors.isEmpty() && !debtors.isEmpty()) {
    const creditor = creditors.pop()!;
    const debtor = debtors.pop()!;

    // Transfer the minimum of what debtor owes and what creditor is owed
    const transferAmount = creditor.amount < debtor.amount ? creditor.amount : debtor.amount;

    if (transferAmount > BigInt(0)) {
      debts.push({
        fromUserId: debtor.userId,
        fromUsername: debtor.username,
        toUserId: creditor.userId,
        toUsername: creditor.username,
        amount: transferAmount,
      });
    }

    // Calculate remainders
    const creditorRemainder = creditor.amount - transferAmount;
    const debtorRemainder = debtor.amount - transferAmount;

    // Re-insert if there's a remainder
    if (creditorRemainder > BigInt(0)) {
      creditors.push({
        ...creditor,
        amount: creditorRemainder,
      });
    }

    if (debtorRemainder > BigInt(0)) {
      debtors.push({
        ...debtor,
        amount: debtorRemainder,
      });
    }
  }

  return debts;
}

// Get simplified debts for a group
export async function getGroupDebts(groupId: string): Promise<{
  balances: UserBalance[];
  simplifiedDebts: SimplifiedDebt[];
}> {
  const balances = await calculateGroupBalances(groupId);
  const simplifiedDebts = simplifyDebts(balances);

  return {
    balances,
    simplifiedDebts,
  };
}

// Get debts for a specific user in a group
export async function getUserDebtsInGroup(
  groupId: string,
  userId: string
): Promise<{
  balance: UserBalance | null;
  owes: SimplifiedDebt[];
  owed: SimplifiedDebt[];
}> {
  const { balances, simplifiedDebts } = await getGroupDebts(groupId);

  const userBalance = balances.find((b) => b.userId === userId) || null;
  const owes = simplifiedDebts.filter((d) => d.fromUserId === userId);
  const owed = simplifiedDebts.filter((d) => d.toUserId === userId);

  return {
    balance: userBalance,
    owes,
    owed,
  };
}
