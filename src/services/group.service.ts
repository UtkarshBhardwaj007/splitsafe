import { prisma } from '@/lib/db';

export interface CreateGroupData {
  name: string;
  description?: string;
  createdById: string;
}

export interface AddMemberData {
  groupId: string;
  userId: string;
}

// Create a new group
export async function createGroup(data: CreateGroupData) {
  const group = await prisma.group.create({
    data: {
      name: data.name,
      description: data.description,
      createdById: data.createdById,
      members: {
        create: {
          userId: data.createdById, // Creator is automatically a member
        },
      },
    },
    include: {
      createdBy: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
      members: {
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
    },
  });

  return group;
}

// Get all groups for a user
export async function getUserGroups(userId: string) {
  const groups = await prisma.group.findMany({
    where: {
      members: {
        some: {
          userId,
        },
      },
    },
    include: {
      createdBy: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
      members: {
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
      _count: {
        select: {
          expenses: true,
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });

  return groups.map((group) => ({
    ...group,
    memberCount: group.members.length,
    expenseCount: group._count.expenses,
  }));
}

// Get a single group by ID
export async function getGroupById(groupId: string, userId: string) {
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      members: {
        some: {
          userId,
        },
      },
    },
    include: {
      createdBy: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
      members: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              email: true,
              wallet: {
                select: {
                  address: true,
                },
              },
            },
          },
        },
      },
      expenses: {
        include: {
          paidBy: {
            select: {
              id: true,
              username: true,
            },
          },
          splits: true,
          votes: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: 10,
      },
    },
  });

  return group;
}

// Update a group
export async function updateGroup(
  groupId: string,
  userId: string,
  data: { name?: string; description?: string }
) {
  // First verify user is the creator
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      createdById: userId,
    },
  });

  if (!group) {
    throw new Error('Group not found or not authorized');
  }

  return prisma.group.update({
    where: { id: groupId },
    data: {
      name: data.name,
      description: data.description,
    },
  });
}

// Delete a group
export async function deleteGroup(groupId: string, userId: string) {
  // First verify user is the creator
  const group = await prisma.group.findFirst({
    where: {
      id: groupId,
      createdById: userId,
    },
  });

  if (!group) {
    throw new Error('Group not found or not authorized');
  }

  return prisma.group.delete({
    where: { id: groupId },
  });
}

// Add a member to a group
export async function addMember(data: AddMemberData, requestingUserId: string) {
  // Verify requesting user is a member of the group
  const isMember = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: data.groupId,
        userId: requestingUserId,
      },
    },
  });

  if (!isMember) {
    throw new Error('Not authorized to add members');
  }

  // Check if user is already a member
  const existingMember = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId: data.groupId,
        userId: data.userId,
      },
    },
  });

  if (existingMember) {
    throw new Error('User is already a member');
  }

  return prisma.groupMember.create({
    data: {
      groupId: data.groupId,
      userId: data.userId,
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
        },
      },
    },
  });
}

// Remove a member from a group
export async function removeMember(
  groupId: string,
  userId: string,
  requestingUserId: string
) {
  // Get the group
  const group = await prisma.group.findUnique({
    where: { id: groupId },
  });

  if (!group) {
    throw new Error('Group not found');
  }

  // Only creator can remove members, or users can remove themselves
  if (group.createdById !== requestingUserId && userId !== requestingUserId) {
    throw new Error('Not authorized to remove members');
  }

  // Cannot remove the creator
  if (userId === group.createdById) {
    throw new Error('Cannot remove the group creator');
  }

  return prisma.groupMember.delete({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
  });
}

// Check if user is a member of a group
export async function isGroupMember(groupId: string, userId: string) {
  const member = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
  });

  return !!member;
}
