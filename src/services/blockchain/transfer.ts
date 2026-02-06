import type { KeyringPair } from '@polkadot/keyring/types';
import { getApi } from './connection';

export interface TransferResult {
  success: boolean;
  txHash?: string;
  blockHash?: string;
  error?: string;
}

export interface TransferStatus {
  status: 'pending' | 'submitted' | 'inBlock' | 'finalized' | 'failed';
  txHash?: string;
  blockHash?: string;
  error?: string;
}

// Transfer tokens to another address
export async function transferTokens(
  fromPair: KeyringPair,
  toAddress: string,
  amount: bigint
): Promise<TransferResult> {
  const api = await getApi();

  return new Promise((resolve) => {
    api.tx.balances
      .transferKeepAlive(toAddress, amount)
      .signAndSend(fromPair, ({ status, dispatchError, txHash }) => {
        if (status.isInBlock || status.isFinalized) {
          if (dispatchError) {
            let errorMessage = 'Unknown error';

            if (dispatchError.isModule) {
              const decoded = api.registry.findMetaError(dispatchError.asModule);
              errorMessage = `${decoded.section}.${decoded.name}: ${decoded.docs.join(' ')}`;
            } else {
              errorMessage = dispatchError.toString();
            }

            resolve({
              success: false,
              txHash: txHash.toHex(),
              error: errorMessage,
            });
          } else {
            resolve({
              success: true,
              txHash: txHash.toHex(),
              blockHash: status.isFinalized
                ? status.asFinalized.toHex()
                : status.asInBlock.toHex(),
            });
          }
        }
      })
      .catch((error) => {
        resolve({
          success: false,
          error: error instanceof Error ? error.message : 'Transfer failed',
        });
      });
  });
}

// Estimate transaction fee
export async function estimateTransferFee(
  fromAddress: string,
  toAddress: string,
  amount: bigint
): Promise<bigint> {
  const api = await getApi();

  const info = await api.tx.balances
    .transferKeepAlive(toAddress, amount)
    .paymentInfo(fromAddress);

  return BigInt(info.partialFee.toString());
}

// Check transaction status by hash (simplified version)
export async function checkTransactionStatus(txHash: string): Promise<TransferStatus> {
  const api = await getApi();

  try {
    // Try to find the transaction in recent blocks
    const header = await api.rpc.chain.getHeader();
    const currentBlock = header.number.toNumber();

    // Check last 50 blocks
    for (let i = 0; i < 50; i++) {
      const blockNumber = currentBlock - i;
      if (blockNumber < 0) break;

      const blockHash = await api.rpc.chain.getBlockHash(blockNumber);
      const signedBlock = await api.rpc.chain.getBlock(blockHash);

      for (const extrinsic of signedBlock.block.extrinsics) {
        if (extrinsic.hash.toHex() === txHash) {
          // Found the transaction - assume finalized if in a block
          return {
            status: 'finalized',
            txHash,
            blockHash: blockHash.toHex(),
          };
        }
      }
    }

    // Transaction not found in recent blocks
    return {
      status: 'pending',
      txHash,
    };
  } catch (error) {
    return {
      status: 'pending',
      txHash,
      error: error instanceof Error ? error.message : 'Failed to check status',
    };
  }
}

// Format amount to human readable
export function formatAmount(amount: bigint, decimals: number = 12): string {
  const divisor = BigInt(10 ** decimals);
  const wholePart = amount / divisor;
  const fractionalPart = amount % divisor;
  return `${wholePart}.${fractionalPart.toString().padStart(decimals, '0').slice(0, 4)} PAS`;
}

// Parse human readable amount to bigint
export function parseAmount(amountStr: string, decimals: number = 12): bigint {
  const [whole, fraction = ''] = amountStr.replace(/[^0-9.]/g, '').split('.');
  const paddedFraction = fraction.slice(0, decimals).padEnd(decimals, '0');
  return BigInt(whole || '0') * BigInt(10 ** decimals) + BigInt(paddedFraction);
}
