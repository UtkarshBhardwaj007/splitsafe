'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, Button, Spinner } from '@/components/ui';
import { WalletCard, WalletExportModal } from '@/components/wallet';
import { useAuth, authFetch } from '@/context/AuthContext';

interface GroupSummary {
  id: string;
  name: string;
  memberCount: number;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);
  const [showExportModal, setShowExportModal] = useState(false);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const response = await authFetch('/api/groups');
        const data = await response.json();
        if (data.success) {
          setGroups(data.groups.slice(0, 3)); // Show first 3 groups
        }
      } catch (error) {
        console.error('Failed to fetch groups:', error);
      } finally {
        setIsLoadingGroups(false);
      }
    };

    fetchGroups();
  }, []);

  return (
    <div className="max-w-6xl mx-auto">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-primary">
          Welcome back, {user?.username}
        </h1>
        <p className="text-secondary mt-1">
          Manage your shared expenses on the blockchain
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Wallet Card - Takes 1 column on large screens */}
        <div className="lg:col-span-1">
          <WalletCard onExport={() => setShowExportModal(true)} />
        </div>

        {/* Quick Actions & Groups - Takes 2 columns on large screens */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Link href="/groups">
                  <Button variant="outline" className="w-full h-20 flex-col">
                    <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    View Groups
                  </Button>
                </Link>
                <Link href="/groups?new=true">
                  <Button variant="primary" className="w-full h-20 flex-col">
                    <svg className="w-6 h-6 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Create Group
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Recent Groups */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Your Groups</CardTitle>
                <Link href="/groups">
                  <Button variant="ghost" size="sm">
                    View all
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingGroups ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : groups.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-6 h-6 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <p className="text-secondary mb-4">No groups yet</p>
                  <Link href="/groups?new=true">
                    <Button size="sm">Create your first group</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {groups.map((group) => (
                    <Link
                      key={group.id}
                      href={`/groups/${group.id}`}
                      className="block"
                    >
                      <div className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/5 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                            <span className="text-accent font-medium">
                              {group.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-primary">{group.name}</p>
                            <p className="text-sm text-secondary">
                              {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* How It Works Section */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>How SplitSafe Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-primary font-bold">1</span>
              </div>
              <h3 className="font-medium text-primary mb-1">Create a Group</h3>
              <p className="text-sm text-secondary">
                Start by creating a group and inviting your friends
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-primary font-bold">2</span>
              </div>
              <h3 className="font-medium text-primary mb-1">Add Expenses</h3>
              <p className="text-sm text-secondary">
                Record shared expenses with equal or custom splits
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-primary font-bold">3</span>
              </div>
              <h3 className="font-medium text-primary mb-1">Vote & Approve</h3>
              <p className="text-sm text-secondary">
                Group members vote to approve or reject expenses
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-success font-bold">4</span>
              </div>
              <h3 className="font-medium text-primary mb-1">Settle On-Chain</h3>
              <p className="text-sm text-secondary">
                Simplified debts are settled via blockchain transfers
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Export Modal */}
      <WalletExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
      />
    </div>
  );
}
