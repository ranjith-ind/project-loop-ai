'use client';

import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, Save, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  workspace: { id: string; name: string };
}

export default function ProfilePage() {
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [nameError, setNameError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/profile');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setName(data.user.name);
        }
      } catch (e) {
        console.error('Failed to load profile', e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSaveName = async () => {
    if (!name.trim()) { setNameError('Name cannot be empty'); return; }
    setNameError('');
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setUser(prev => prev ? { ...prev, name: data.user.name } : null);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } else {
        const err = await res.json();
        setNameError(err.error || 'Failed to save');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPwError('');
    setPwSuccess('');
    if (newPassword !== confirmPassword) { setPwError('Passwords do not match'); return; }
    if (newPassword.length < 8) { setPwError('Password must be at least 8 characters'); return; }
    setPwSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.ok) {
        setPwSuccess('Password updated successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPwSuccess(''), 3000);
      } else {
        const err = await res.json();
        setPwError(err.error || 'Failed to change password');
      }
    } finally {
      setPwSaving(false);
    }
  };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U';

  if (loading) {
    return (
      <div className="p-8 max-w-2xl mx-auto space-y-5 animate-pulse">
        <div className="h-8 w-48 bg-[#181818] rounded-lg" />
        <div className="h-48 bg-[#181818] border border-[#2A2A2A] rounded-[18px]" />
        <div className="h-64 bg-[#181818] border border-[#2A2A2A] rounded-[18px]" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#FAFAFA] tracking-tight">Profile</h1>
        <p className="text-sm text-[#71717A] mt-1">Manage your personal information and security settings.</p>
      </div>

      {/* Avatar + identity card */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-[#1F1F1F] border-2 border-[#2A2A2A] flex items-center justify-center text-xl font-bold text-[#FAFAFA] flex-shrink-0">
          {initials}
        </div>
        <div>
          <p className="text-base font-semibold text-[#FAFAFA]">{user?.name}</p>
          <p className="text-sm text-[#71717A]">{user?.email}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[10px] font-medium uppercase tracking-widest text-[#71717A] bg-[#1F1F1F] border border-[#2A2A2A] px-2 py-0.5 rounded-full">
              {user?.role}
            </span>
            <span className="text-[10px] text-[#71717A]">{user?.workspace?.name}</span>
          </div>
        </div>
      </div>

      {/* Personal Info */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#222222] flex items-center gap-2">
          <User className="w-4 h-4 text-[#71717A]" />
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Personal Information</h2>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 uppercase tracking-widest">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors"
            />
            {nameError && <p className="text-xs text-[#DC2626] mt-1.5">{nameError}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 uppercase tracking-widest">Email Address</label>
            <div className="relative">
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#71717A] cursor-not-allowed opacity-60 focus:outline-none"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <Mail className="w-4 h-4 text-[#3B3B3B]" />
              </div>
            </div>
            <p className="text-xs text-[#71717A] mt-1">Email cannot be changed. Contact support if needed.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 uppercase tracking-widest">Role</label>
            <div className="bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#71717A] flex items-center gap-2">
              <Shield className="w-4 h-4" />
              {user?.role}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleSaveName}
              disabled={saving}
              className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium rounded-[10px] px-4 py-2.5 hover:opacity-90 disabled:opacity-50 transition-all duration-200"
            >
              {saved ? (
                <><CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Saved</>
              ) : saving ? (
                <><div className="w-4 h-4 rounded-full border-2 border-[#0A0A0A] border-t-transparent animate-spin" /> Saving...</>
              ) : (
                <><Save className="w-4 h-4" /> Save Changes</>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#222222] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#71717A]" />
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Change Password</h2>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 uppercase tracking-widest">Current Password</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 pr-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#A1A1AA]"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 uppercase tracking-widest">New Password</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 pr-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#A1A1AA]"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {newPassword.length > 0 && (
              <div className="flex items-center gap-2 mt-1.5">
                <div className={`h-1 flex-1 rounded-full ${newPassword.length >= 8 ? 'bg-[#16A34A]' : 'bg-[#D97706]'}`} />
                <span className={`text-[10px] ${newPassword.length >= 8 ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                  {newPassword.length >= 8 ? 'Strong' : 'Weak'}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A1A1AA] mb-1.5 uppercase tracking-widest">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors"
            />
          </div>

          {pwError && <p className="text-xs text-[#DC2626]">{pwError}</p>}
          {pwSuccess && (
            <p className="text-xs text-[#16A34A] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> {pwSuccess}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <button
              onClick={handleChangePassword}
              disabled={pwSaving || !currentPassword || !newPassword || newPassword.length < 8 || !confirmPassword}
              className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium rounded-[10px] px-4 py-2.5 hover:opacity-90 disabled:opacity-50 transition-all duration-200"
            >
              {pwSaving ? (
                <><div className="w-4 h-4 rounded-full border-2 border-[#0A0A0A] border-t-transparent animate-spin" /> Updating...</>
              ) : (
                'Update Password'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-[#181818] border border-[#DC2626]/20 rounded-[18px] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DC2626]/10">
          <h2 className="text-sm font-semibold text-[#DC2626]">Danger Zone</h2>
        </div>
        <div className="p-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[#FAFAFA]">Delete Account</p>
            <p className="text-xs text-[#71717A] mt-0.5">Permanently delete your account and all associated data.</p>
          </div>
          <button className="bg-[#DC2626]/10 border border-[#DC2626]/30 text-[#DC2626] text-sm px-4 py-2 rounded-[10px] hover:bg-[#DC2626]/20 transition-all duration-200">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
