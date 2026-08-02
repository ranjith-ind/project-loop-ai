'use client';

import React, { useState, useEffect } from 'react';
import { UserPlus, Trash2, Mail, ShieldAlert, FileSearch, Eye } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Analyst' | 'Viewer';
  joinedAt: string;
  lastActive: string | null;
}

interface Invitation {
  id: string;
  email: string;
  role: 'Analyst' | 'Viewer';
  expiresAt: string;
  token?: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [filterRole, setFilterRole] = useState<'All' | 'Admin' | 'Analyst' | 'Viewer'>('All');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [mutationError, setMutationError] = useState('');
  
  const showMutationError = (msg: string) => {
    setMutationError(msg);
    setTimeout(() => setMutationError(''), 4000);
  };
  
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Analyst' | 'Viewer'>('Analyst');
  const [inviting, setInviting] = useState(false);
  const [inviteResultToken, setInviteResultToken] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
    fetchInvitations();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      } else {
        setFetchError('Failed to load members. Please refresh.');
      }
    } catch (error) {
      console.error('Failed to fetch users', error);
      setFetchError('Network error — could not load members.');
    } finally {
      setLoading(false);
    }
  };

  const fetchInvitations = async () => {
    try {
      const res = await fetch('/api/users/invite');
      if (res.ok) {
        const data = await res.json();
        setInvitations(data.invitations || []);
      }
    } catch (error) {
      console.error('Failed to fetch invitations', error);
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, role: newRole as any } : u));
      }
    } catch (error) {
      console.error('Failed to update role', error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        setUsers(users.filter(u => u.id !== userId));
      } else {
        showMutationError('Failed to delete user. Please try again.');
      }
    } catch (error) {
      console.error('Failed to delete user', error);
      showMutationError('Network error — could not delete user.');
    }
  };

  const handleCancelInvite = async (invitationId: string) => {
    try {
      const res = await fetch(`/api/users/invite?invitationId=${invitationId}`, { method: 'DELETE' });
      if (res.ok) {
        setInvitations(invitations.filter(i => i.id !== invitationId));
      } else {
        showMutationError('Failed to cancel invitation. Please try again.');
      }
    } catch (error) {
      console.error('Failed to cancel invitation', error);
      showMutationError('Network error — could not cancel invitation.');
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteResultToken(null);
    try {
      const res = await fetch('/api/users/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.invitation?.token) {
          setInviteResultToken(data.invitation.token);
        }
        await fetchInvitations();
      }
    } catch (error) {
      console.error('Failed to send invite', error);
    } finally {
      setInviting(false);
    }
  };

  const closeInviteModal = () => {
    setShowInviteModal(false);
    setInviteEmail('');
    setInviteRole('Analyst');
    setInviteResultToken(null);
  };

  const filteredUsers = filterRole === 'All' ? users : users.filter(u => u.role === filterRole);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 pb-24 h-full overflow-y-auto bg-[#0A0A0A]">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#FAFAFA]">Team & Permissions</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">{users.length} members in workspace</p>
        </div>
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all duration-200"
        >
          <UserPlus className="w-4 h-4" />
          Invite Member
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-6">
        {['All', 'Admin', 'Analyst', 'Viewer'].map((role) => (
          <button
            key={role}
            onClick={() => setFilterRole(role as any)}
            className={`px-4 py-2 text-sm rounded-full transition-all duration-200 ${
              filterRole === role
                ? 'bg-[#1F1F1F] text-[#FAFAFA] font-medium'
                : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#111111]'
            }`}
          >
            {role}
          </button>
        ))}
      </div>

      {/* Error states */}
      {fetchError && (
        <div className="mb-4 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[10px] px-4 py-3 text-sm text-[#DC2626]">
          {fetchError}
        </div>
      )}
      {mutationError && (
        <div className="mb-4 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[10px] px-4 py-3 text-sm text-[#DC2626]">
          {mutationError}
        </div>
      )}

      {/* Table */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden mb-12">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#2A2A2A] bg-[#111111]/50 text-[#71717A] text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-medium">Member</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 font-medium">Last Active</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-[#71717A] text-sm">Loading members...</td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-[#71717A] text-sm">No members found</td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-[#1F1F1F]/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#1F1F1F] border border-[#2A2A2A] flex items-center justify-center text-xs font-medium text-[#A1A1AA]">
                          {getInitials(user.name)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-[#FAFAFA]">{user.name}</div>
                          <div className="text-xs text-[#71717A]">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] text-xs rounded-md px-2 py-1.5 focus:outline-none focus:border-[#3B3B3B] cursor-pointer"
                      >
                        <option value="Admin">Admin</option>
                        <option value="Analyst">Analyst</option>
                        <option value="Viewer">Viewer</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#A1A1AA]">{formatDate(user.joinedAt)}</td>
                    <td className="px-6 py-4 text-sm text-[#A1A1AA]">
                      {user.lastActive ? `${user.lastActive} days ago` : 'Never'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="text-[#71717A] hover:text-[#DC2626] transition-colors p-1.5 rounded-md hover:bg-[#DC2626]/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Invitations */}
      {invitations.length > 0 && (
        <div className="mb-12">
          <h2 className="text-lg font-medium text-[#FAFAFA] mb-4">Pending Invitations</h2>
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden">
            <ul className="divide-y divide-[#2A2A2A]">
              {invitations.map((invite) => (
                <li key={invite.id} className="px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#111111] border border-[#222222] flex items-center justify-center">
                      <Mail className="w-4 h-4 text-[#71717A]" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#FAFAFA]">{invite.email}</div>
                      <div className="text-xs text-[#71717A]">Role: {invite.role} • Expires {formatDate(invite.expiresAt)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] px-3 py-1.5 rounded-md hover:bg-[#1F1F1F] transition-colors">
                      Resend
                    </button>
                    <button
                      onClick={() => handleCancelInvite(invite.id)}
                      className="text-xs font-medium text-[#DC2626] hover:text-[#DC2626] px-3 py-1.5 rounded-md hover:bg-[#DC2626]/10 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Role Descriptions */}
      <div>
        <h2 className="text-lg font-medium text-[#FAFAFA] mb-4">Roles & Permissions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
            <div className="w-10 h-10 rounded-full bg-[#FAFAFA]/10 flex items-center justify-center mb-4 border border-[#FAFAFA]/20">
              <ShieldAlert className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h3 className="text-sm font-semibold text-[#FAFAFA] mb-2">Admin</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">Full access. Manage team, settings, view all data.</p>
          </div>
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
            <div className="w-10 h-10 rounded-full bg-[#1F1F1F] flex items-center justify-center mb-4 border border-[#2A2A2A]">
              <FileSearch className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h3 className="text-sm font-semibold text-[#FAFAFA] mb-2">Analyst</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">Can upload feedback, run AI, manage content.</p>
          </div>
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
            <div className="w-10 h-10 rounded-full bg-[#1F1F1F] flex items-center justify-center mb-4 border border-[#2A2A2A]">
              <Eye className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h3 className="text-sm font-semibold text-[#FAFAFA] mb-2">Viewer</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">Read-only access to all workspace data.</p>
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-w-md w-full shadow-2xl">
            <h2 className="text-lg font-semibold text-[#FAFAFA] mb-5">Invite Team Member</h2>
            
            {inviteResultToken ? (
              <div className="space-y-4">
                <div className="bg-[#16A34A]/10 border border-[#16A34A]/20 rounded-[10px] p-4 text-[#16A34A] text-sm">
                  Invitation created successfully!
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Magic Link Token (Dev Mode)</label>
                  <div className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] p-3 font-mono text-xs text-[#FAFAFA] break-all select-all">
                    {inviteResultToken}
                  </div>
                </div>
                <div className="pt-4 flex justify-end">
                  <button
                    onClick={closeInviteModal}
                    className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInvite} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Email Address</label>
                  <input
                    required
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as any)}
                    className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none"
                  >
                    <option value="Analyst">Analyst</option>
                    <option value="Viewer">Viewer</option>
                  </select>
                  <p className="text-xs text-[#71717A] mt-2">Admins must be added by a super admin.</p>
                </div>
                <div className="pt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeInviteModal}
                    className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={inviting || !inviteEmail}
                    className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all disabled:opacity-70"
                  >
                    {inviting ? 'Sending...' : 'Send Invitation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
