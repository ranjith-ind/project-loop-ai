'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { UserPlus, Trash2, Mail, ShieldAlert, Search, ChevronLeft, ChevronRight } from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'ANALYST' | 'VIEWER';
  createdAt: string;
  lastActiveAt: string | null;
}

interface Invitation {
  id: string;
  email: string;
  role: 'ADMIN' | 'ANALYST' | 'VIEWER';
  expiresAt: string;
  token?: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [filterRole, setFilterRole] = useState<'All' | 'ADMIN' | 'ANALYST' | 'VIEWER'>('All');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [mutationError, setMutationError] = useState('');
  
  // Search & Pagination
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'ANALYST' | 'VIEWER'>('ANALYST');
  const [inviting, setInviting] = useState(false);
  const [inviteResultToken, setInviteResultToken] = useState<string | null>(null);

  const showMutationError = (msg: string) => {
    setMutationError(msg);
    setTimeout(() => setMutationError(''), 4000);
  };

  const fetchUsers = useCallback(async (pageNum = page, searchQuery = search) => {
    setLoading(true);
    setFetchError('');
    try {
      const query = new URLSearchParams({
        page: String(pageNum),
        limit: '10',
        search: searchQuery,
      });
      const res = await fetch(`/api/users?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        setTotalUsers(data.total || 0);
      } else {
        setFetchError('Failed to load members. Please refresh.');
      }
    } catch (error) {
      console.error('Failed to fetch users', error);
      setFetchError('Network error — could not load members.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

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

  useEffect(() => {
    fetchUsers();
    fetchInvitations();
  }, [page]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    setPage(1);
    fetchUsers(1, val);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    setMutationError('');
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, role: newRole as any } : u));
      } else {
        const err = await res.json();
        showMutationError(err.error || 'Failed to update role');
      }
    } catch (error) {
      console.error('Failed to update role', error);
      showMutationError('Network error — could not update role');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setMutationError('');
    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        setUsers(users.filter(u => u.id !== userId));
        setPage(1);
        await fetchUsers(1);
      } else {
        const err = await res.json();
        showMutationError(err.error || 'Failed to delete user');
      }
    } catch (error) {
      console.error('Failed to delete user', error);
      showMutationError('Network error — could not delete user.');
    }
  };

  const handleCancelInvite = async (invitationId: string) => {
    setMutationError('');
    try {
      const res = await fetch(`/api/users/invite?invitationId=${invitationId}`, { method: 'DELETE' });
      if (res.ok) {
        setInvitations(invitations.filter(i => i.id !== invitationId));
      } else {
        const err = await res.json();
        showMutationError(err.error || 'Failed to cancel invitation');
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
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to send invite');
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
    setInviteRole('ANALYST');
    setInviteResultToken(null);
  };

  const filteredUsers = filterRole === 'All' ? users : users.filter(u => u.role === filterRole);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  };

  const totalPages = Math.ceil(totalUsers / 10);

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 pb-24 h-full overflow-y-auto bg-[#0A0A0A]">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#FAFAFA]">Team & Permissions</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">{totalUsers} members in workspace</p>
        </div>
        <button
          onClick={() => setShowInviteModal(true)}
          className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all duration-200"
        >
          <UserPlus className="w-4 h-4" />
          Invite Member
        </button>
      </div>

      {/* Search & Tabs Filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          {['All', 'ADMIN', 'ANALYST', 'VIEWER'].map((role) => (
            <button
              key={role}
              onClick={() => setFilterRole(role as any)}
              className={`px-4 py-2 text-xs rounded-full transition-all duration-200 uppercase tracking-wider font-semibold ${
                filterRole === role
                  ? 'bg-[#1F1F1F] text-[#FAFAFA]'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#111111]'
              }`}
            >
              {role === 'All' ? 'All Roles' : role}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#71717A]" />
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={handleSearchChange}
            className="w-full bg-[#111111] border border-[#2A2A2A] text-xs text-[#FAFAFA] placeholder:text-[#71717A] rounded-[8px] pl-9 pr-3.5 py-2 focus:border-[#3B3B3B] focus:outline-none"
          />
        </div>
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
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden mb-8">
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
                        <option value="ADMIN">Admin</option>
                        <option value="ANALYST">Analyst</option>
                        <option value="VIEWER">Viewer</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#A1A1AA]">{formatDate(user.createdAt)}</td>
                    <td className="px-6 py-4 text-sm text-[#A1A1AA]">
                      {user.lastActiveAt ? formatDate(user.lastActiveAt) : 'Never'}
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

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#2A2A2A] flex items-center justify-between bg-[#111111]/30">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="p-1.5 border border-[#2A2A2A] rounded-[8px] hover:bg-[#1F1F1F] text-[#A1A1AA] disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#71717A]">Page {page} of {totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="p-1.5 border border-[#2A2A2A] rounded-[8px] hover:bg-[#1F1F1F] text-[#A1A1AA] disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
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
                    {invite.token && (
                      <button 
                        onClick={() => {
                          const url = `${window.location.origin}/accept-invite?token=${invite.token}`;
                          navigator.clipboard.writeText(url);
                          alert('Invite link copied to clipboard!');
                        }}
                        className="text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] px-3 py-1.5 rounded-md hover:bg-[#1F1F1F] transition-colors"
                      >
                        Copy Link
                      </button>
                    )}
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA] flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-[#71717A]" /> Administrators</h3>
          <p className="text-xs text-[#71717A] mt-2 leading-relaxed">Full access to modify team members, integrations, billing configurations, and workspace settings.</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA] flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-[#71717A]" /> Analysts</h3>
          <p className="text-xs text-[#71717A] mt-2 leading-relaxed">Can submit data imports, trigger themes calculations, build dynamic queries, and generate report layouts.</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA] flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-[#71717A]" /> Viewers</h3>
          <p className="text-xs text-[#71717A] mt-2 leading-relaxed">Read-only layout permissions. Can browse the dashboard, look up existing reports, and inspect classifications.</p>
        </div>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-w-md w-full shadow-2xl">
            <h2 className="text-lg font-semibold text-[#FAFAFA] mb-5">Invite Team Member</h2>
            <form onSubmit={handleInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Email Address</label>
                <input
                  required
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="e.g. name@company.com"
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Role Permission</label>
                <select
                  value={inviteRole}
                  onChange={e => setInviteRole(e.target.value as any)}
                  className="w-full bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] text-sm rounded-[10px] px-3.5 py-2.5 focus:border-[#3B3B3B] focus:outline-none"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="ANALYST">Analyst</option>
                  <option value="VIEWER">Viewer</option>
                </select>
              </div>

              {inviteResultToken && (
                <div className="mt-3 p-3 bg-white/5 border border-[#2A2A2A] rounded-[8px] text-xs space-y-1">
                  <div className="text-[#A1A1AA]">Direct Invitation Link:</div>
                  <div className="text-[#FAFAFA] font-mono select-all break-all bg-black/40 p-2 rounded border border-[#2A2A2A]">
                    {window.location.origin}/accept-invite?token={inviteResultToken}
                  </div>
                </div>
              )}

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeInviteModal}
                  className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2.5 text-sm font-medium hover:opacity-90 transition-all disabled:opacity-70"
                >
                  {inviting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Inviting...
                    </>
                  ) : (
                    'Send Invitation'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Loader2(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
  );
}
