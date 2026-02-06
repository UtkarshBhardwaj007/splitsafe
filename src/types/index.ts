// Expense statuses
export const ExpenseStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

export type ExpenseStatusType = (typeof ExpenseStatus)[keyof typeof ExpenseStatus];

// Vote types
export const VoteType = {
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
} as const;

export type VoteTypeValue = (typeof VoteType)[keyof typeof VoteType];

// Settlement statuses
export const SettlementStatus = {
  PENDING: 'PENDING',
  SUBMITTED: 'SUBMITTED',
  CONFIRMED: 'CONFIRMED',
  FAILED: 'FAILED',
} as const;

export type SettlementStatusType = (typeof SettlementStatus)[keyof typeof SettlementStatus];

// Notification types
export const NotificationType = {
  EXPENSE_ADDED: 'EXPENSE_ADDED',
  EXPENSE_APPROVED: 'EXPENSE_APPROVED',
  EXPENSE_REJECTED: 'EXPENSE_REJECTED',
  VOTE_RECEIVED: 'VOTE_RECEIVED',
  SETTLEMENT_INITIATED: 'SETTLEMENT_INITIATED',
  SETTLEMENT_COMPLETED: 'SETTLEMENT_COMPLETED',
  SETTLEMENT_FAILED: 'SETTLEMENT_FAILED',
  GROUP_INVITATION: 'GROUP_INVITATION',
  MEMBER_JOINED: 'MEMBER_JOINED',
} as const;

export type NotificationTypeValue = (typeof NotificationType)[keyof typeof NotificationType];

// User types
export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithWallet extends User {
  wallet?: {
    address: string;
  } | null;
}

// Wallet types
export interface Wallet {
  id: string;
  userId: string;
  address: string;
  createdAt: Date;
}

export interface WalletWithBalance extends Wallet {
  balance?: string;
}

// Group types
export interface Group {
  id: string;
  name: string;
  description: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface GroupWithMembers extends Group {
  members: GroupMember[];
  createdBy: User;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  joinedAt: Date;
  user: User;
}

// Expense types
export interface Expense {
  id: string;
  groupId: string;
  description: string;
  amount: bigint | string;
  paidById: string;
  status: ExpenseStatusType;
  approvalDeadline: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ExpenseWithDetails extends Expense {
  paidBy: User;
  splits: ExpenseSplit[];
  votes: ExpenseVote[];
}

export interface ExpenseSplit {
  id: string;
  expenseId: string;
  userId: string;
  amount: bigint | string;
  isPayer: boolean;
  user?: User;
}

export interface ExpenseVote {
  id: string;
  expenseId: string;
  userId: string;
  vote: VoteTypeValue;
  createdAt: Date;
  user?: User;
}

// Settlement types
export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amount: bigint | string;
  txHash: string | null;
  status: SettlementStatusType;
  createdAt: Date;
  updatedAt: Date;
}

export interface SettlementWithUsers extends Settlement {
  fromUser: User;
  toUser: User;
}

// Notification types
export interface Notification {
  id: string;
  userId: string;
  type: NotificationTypeValue;
  title: string;
  message: string;
  data: string | null;
  read: boolean;
  createdAt: Date;
}

// Debt types
export interface Debt {
  fromUserId: string;
  toUserId: string;
  amount: bigint;
  fromUser?: User;
  toUser?: User;
}

export interface UserBalance {
  userId: string;
  user?: User;
  netBalance: bigint; // Positive = owed money, Negative = owes money
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Auth types
export interface AuthUser {
  id: string;
  username: string;
  email: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface JWTPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}
