import { prisma } from '@/lib/db';
import { SettlementStatus } from '@/types';
import { getWalletByUserId, recoverKeypair } from '@/services/blockchain/wallet';
import { transferTokens, checkTransactionStatus } from '@/services/blockchain/transfer';

export interface CreateSettlementData {
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: bigint;
}

// Create a new settlement record
export async function createSettlement(data: CreateSettlementData) {
  return prisma.settlement.create({
    data: {
      groupId: data.groupId,
      fromUserId: data.fromUserId,
      toUserId: data.toUserId,
      amount: data.amount,
      status: SettlementStatus.PENDING,
    },
    include: {
      fromUser: {
        select: {
          id: true,
          username: true,
        },
      },
      toUser: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });
}

// Execute settlement on-chain
export async function executeSettlement(
  settlementId: string,
  password: string
): Promise<{
  success: boolean;
  txHash?: string;
  error?: string;
}> {
  // Get settlement
  const settlement = await prisma.settlement.findUnique({
    where: { id: settlementId },
    include: {
      fromUser: {
        include: {
          wallet: true,
        },
      },
      toUser: {
        include: {
          wallet: true,
        },
      },
    },
  });

  if (!settlement) {
    return { success: false, error: 'Settlement not found' };
  }

  if (settlement.status !== SettlementStatus.PENDING) {
    return { success: false, error: 'Settlement is not pending' };
  }

  // Get sender's wallet
  const senderWallet = await getWalletByUserId(settlement.fromUserId);
  if (!senderWallet) {
    return { success: false, error: 'Sender wallet not found' };
  }

  // Get recipient's wallet address
  const recipientWallet = await getWalletByUserId(settlement.toUserId);
  if (!recipientWallet) {
    return { success: false, error: 'Recipient wallet not found' };
  }

  // Recover sender's keypair
  let senderKeypair;
  try {
    senderKeypair = await recoverKeypair(senderWallet, password);
  } catch {
    return { success: false, error: 'Invalid password or failed to decrypt wallet' };
  }

  // Update settlement to SUBMITTED
  await prisma.settlement.update({
    where: { id: settlementId },
    data: { status: SettlementStatus.SUBMITTED },
  });

  // Execute transfer
  const result = await transferTokens(
    senderKeypair,
    recipientWallet.address,
    settlement.amount
  );

  if (result.success && result.txHash) {
    // Update settlement with tx hash and confirm status
    await prisma.settlement.update({
      where: { id: settlementId },
      data: {
        txHash: result.txHash,
        status: SettlementStatus.CONFIRMED,
      },
    });

    return { success: true, txHash: result.txHash };
  } else {
    // Update settlement to FAILED
    await prisma.settlement.update({
      where: { id: settlementId },
      data: { status: SettlementStatus.FAILED },
    });

    return { success: false, error: result.error || 'Transfer failed' };
  }
}

// Get settlement by ID
export async function getSettlementById(settlementId: string) {
  return prisma.settlement.findUnique({
    where: { id: settlementId },
    include: {
      fromUser: {
        select: {
          id: true,
          username: true,
        },
      },
      toUser: {
        select: {
          id: true,
          username: true,
        },
      },
      group: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

// Check settlement status from blockchain
export async function checkSettlementStatus(settlementId: string) {
  const settlement = await prisma.settlement.findUnique({
    where: { id: settlementId },
  });

  if (!settlement) {
    return { status: 'not_found' as const };
  }

  if (!settlement.txHash) {
    return { status: settlement.status };
  }

  // Check on-chain status
  const txStatus = await checkTransactionStatus(settlement.txHash);

  // Update settlement status if finalized
  if (txStatus.status === 'finalized' && settlement.status !== SettlementStatus.CONFIRMED) {
    await prisma.settlement.update({
      where: { id: settlementId },
      data: { status: SettlementStatus.CONFIRMED },
    });
  } else if (txStatus.status === 'failed' && settlement.status !== SettlementStatus.FAILED) {
    await prisma.settlement.update({
      where: { id: settlementId },
      data: { status: SettlementStatus.FAILED },
    });
  }

  return {
    status: settlement.status,
    txHash: settlement.txHash,
    blockchainStatus: txStatus.status,
    blockHash: txStatus.blockHash,
  };
}

// Get all settlements for a group
export async function getGroupSettlements(groupId: string) {
  return prisma.settlement.findMany({
    where: { groupId },
    include: {
      fromUser: {
        select: {
          id: true,
          username: true,
        },
      },
      toUser: {
        select: {
          id: true,
          username: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

// Get settlements for a user
export async function getUserSettlements(userId: string) {
  return prisma.settlement.findMany({
    where: {
      OR: [
        { fromUserId: userId },
        { toUserId: userId },
      ],
    },
    include: {
      fromUser: {
        select: {
          id: true,
          username: true,
        },
      },
      toUser: {
        select: {
          id: true,
          username: true,
        },
      },
      group: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}
