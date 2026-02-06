'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Modal, ModalFooter, Button, Input, Spinner } from '@/components/ui';

interface User {
  id: string;
  username: string;
  email: string;
}

interface AddMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupId: string;
  existingMemberIds: string[];
  onMemberAdded: (member: User) => void;
}

export function AddMemberModal({
  isOpen,
  onClose,
  groupId,
  existingMemberIds,
  onMemberAdded,
}: AddMemberModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isAdding, setIsAdding] = useState<string | null>(null);
  const [error, setError] = useState('');

  const searchUsers = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
      const data = await response.json();

      if (data.success) {
        // Filter out existing members
        const filteredUsers = data.users.filter(
          (user: User) => !existingMemberIds.includes(user.id)
        );
        setSearchResults(filteredUsers);
      }
    } catch {
      console.error('Search failed');
    } finally {
      setIsSearching(false);
    }
  }, [existingMemberIds]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      searchUsers(searchQuery);
    }, 300);

    return () => clearTimeout(debounce);
  }, [searchQuery, searchUsers]);

  const handleAddMember = async (user: User) => {
    setIsAdding(user.id);
    setError('');

    try {
      const response = await fetch(`/api/groups/${groupId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });

      const data = await response.json();

      if (data.success) {
        onMemberAdded(user);
        setSearchResults((prev) => prev.filter((u) => u.id !== user.id));
      } else {
        setError(data.error || 'Failed to add member');
      }
    } catch {
      setError('Network error');
    } finally {
      setIsAdding(null);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setSearchResults([]);
    setError('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Member" size="md">
      <div className="space-y-4">
        {error && (
          <div className="p-3 bg-warning/10 border border-warning/20 rounded-lg text-warning text-sm">
            {error}
          </div>
        )}

        <Input
          label="Search users"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by username or email..."
          leftIcon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          }
        />

        <div className="min-h-[200px]">
          {isSearching ? (
            <div className="flex items-center justify-center py-8">
              <Spinner />
            </div>
          ) : searchQuery.length < 2 ? (
            <div className="text-center py-8 text-secondary">
              Type at least 2 characters to search
            </div>
          ) : searchResults.length === 0 ? (
            <div className="text-center py-8 text-secondary">
              No users found
            </div>
          ) : (
            <div className="space-y-2">
              {searchResults.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg border border-secondary/20 hover:border-primary/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                      <span className="text-accent font-medium">
                        {user.username.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-primary">{user.username}</p>
                      <p className="text-sm text-secondary">{user.email}</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddMember(user)}
                    isLoading={isAdding === user.id}
                    disabled={isAdding !== null}
                  >
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <ModalFooter>
          <Button variant="ghost" onClick={handleClose}>
            Done
          </Button>
        </ModalFooter>
      </div>
    </Modal>
  );
}
