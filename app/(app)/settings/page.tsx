'use client';

import React, { useState, useEffect } from 'react';
import { 
  Building, Key, Plug,
  AlertTriangle, CheckCircle2,
  Eye, EyeOff, Copy, RefreshCw, X
} from 'lucide-react';
import { useUser } from '@/lib/user-context';

export default function SettingsPage() {
  const user = useUser();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'general' | 'integrations' | 'apikeys'>('general');
  
  // Workspace State
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceDescription, setWorkspaceDescription] = useState('');
  const [workspaceLogo, setWorkspaceLogo] = useState('');
  const [workspaceId, setWorkspaceId] = useState('');
  const [stats, setStats] = useState({ users: 0, feedback: 0 });
  const [wsSaving, setWsSaving] = useState(false);
  const [wsStatus, setWsStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [wsError, setWsError] = useState('');

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdStatus, setPwdStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [pwdError, setPwdError] = useState('');

  // API Key State
  const [apiKey, setApiKey] = useState('sk-loop-abc123def456ghi789jkl012mno345pqr');
  const [keyRevealed, setKeyRevealed] = useState(false);
  const [showKeyConfirm, setShowKeyConfirm] = useState(false);

  // Delete Workspace State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const res = await fetch('/api/workspace');
        if (res.ok) {
          const data = await res.json();
          setWorkspaceName(data.workspace?.name || '');
          setWorkspaceDescription(data.workspace?.description || '');
          setWorkspaceLogo(data.workspace?.logo || '');
          setWorkspaceId(data.workspace?.id || '');
          setStats({ users: data.usersCount || 0, feedback: data.feedbackCount || 0 });
        }
      } catch (error) {
        console.error('Failed to fetch workspace', error);
      }
    };
    fetchWorkspace();
  }, []);

  const saveWorkspace = async () => {
    if (!isAdmin) return;
    setWsSaving(true);
    setWsStatus('idle');
    setWsError('');
    try {
      const res = await fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: workspaceName,
          description: workspaceDescription,
          logo: workspaceLogo
        })
      });
      if (res.ok) {
        setWsStatus('success');
        setTimeout(() => setWsStatus('idle'), 3000);
      } else {
        const data = await res.json();
        setWsError(data.error || 'Failed to update workspace');
        setWsStatus('error');
      }
    } catch (error) {
      setWsError('Network error');
      setWsStatus('error');
    } finally {
      setWsSaving(false);
    }
  };

  const changePassword = async () => {
    setPwdError('');
    setPwdStatus('idle');
    if (newPassword !== confirmPassword) {
      setPwdError('Passwords do not match');
      setPwdStatus('error');
      return;
    }
    setPwdSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      if (res.ok) {
        setPwdStatus('success');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPwdStatus('idle'), 3000);
      } else {
        const data = await res.json();
        setPwdError(data.error || 'Failed to change password');
        setPwdStatus('error');
      }
    } catch (error) {
      setPwdError('Network error');
      setPwdStatus('error');
    } finally {
      setPwdSaving(false);
    }
  };

  const regenerateKey = () => {
    if (!isAdmin) return;
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let newKey = 'sk-loop-';
    for (let i = 0; i < 24; i++) newKey += chars.charAt(Math.floor(Math.random() * chars.length));
    setApiKey(newKey);
    setShowKeyConfirm(false);
    setKeyRevealed(true);
  };

  const copyKey = () => {
    navigator.clipboard.writeText(apiKey);
  };

  const integrations = [
    { id: 'zendesk', name: 'Zendesk', description: 'Sync support tickets as feedback', connected: true },
    { id: 'intercom', name: 'Intercom', description: 'Import conversations and tags', connected: false },
    { id: 'salesforce', name: 'Salesforce', description: 'Link feedback to CRM accounts', connected: false },
    { id: 'slack', name: 'Slack', description: 'Send alerts to channels', comingSoon: true },
    { id: 'hubspot', name: 'HubSpot', description: 'Sync contacts and companies', comingSoon: true },
    { id: 'zapier', name: 'Zapier', description: 'Connect with 5000+ apps', comingSoon: true },
  ];

  // 1. Role Permission check: VIEWER is completely forbidden
  if (user?.role === 'VIEWER') {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#0A0A0A] p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/20 flex items-center justify-center text-[#DC2626] mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-semibold text-[#FAFAFA]">403 Forbidden</h1>
        <p className="text-sm text-[#A1A1AA] mt-2 max-w-sm">
          You do not have permission to access the workspace settings page. Contact your administrator if you need access.
        </p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1200px] mx-auto w-full relative">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#FAFAFA]">Settings</h1>
        <p className="text-[#A1A1AA] mt-1">Manage your workspace, integrations, and preferences.</p>
      </div>

      <div className="flex gap-8">
        {/* Sidebar Nav */}
        <div className="w-64 shrink-0 space-y-1">
          <button 
            onClick={() => setActiveTab('general')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${activeTab === 'general' ? 'bg-[#1F1F1F] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:bg-[#181818] hover:text-[#FAFAFA]'}`}
          >
            <Building className="w-4 h-4" /> General
          </button>
          <button 
            onClick={() => setActiveTab('integrations')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${activeTab === 'integrations' ? 'bg-[#1F1F1F] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:bg-[#181818] hover:text-[#FAFAFA]'}`}
          >
            <Plug className="w-4 h-4" /> Integrations
          </button>
          <button 
            onClick={() => setActiveTab('apikeys')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${activeTab === 'apikeys' ? 'bg-[#1F1F1F] text-[#FAFAFA]' : 'text-[#A1A1AA] hover:bg-[#181818] hover:text-[#FAFAFA]'}`}
          >
            <Key className="w-4 h-4" /> API Keys
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1">
          {activeTab === 'general' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
              {/* Workspace Section */}
              <section className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-[#FAFAFA]">Workspace Settings</h2>
                    <p className="text-sm text-[#A1A1AA]">Manage your workspace details.</p>
                  </div>
                  <span className="bg-[#FAFAFA] text-[#0A0A0A] text-xs font-bold px-2 py-1 rounded-[6px]">PRO PLAN</span>
                </div>
                <div className="max-w-md space-y-4">
                  {/* Workspace Profile Preview & Logo */}
                  <div className="flex items-center gap-4 p-4 bg-[#131313] border border-[#2A2A2A] rounded-xl mb-4">
                    <div className="w-16 h-16 rounded-xl bg-white text-black text-2xl font-bold flex items-center justify-center border border-[#2A2A2A] shrink-0">
                      {workspaceLogo ? workspaceLogo.slice(0, 2).toUpperCase() : workspaceName.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="text-sm font-semibold text-[#FAFAFA]">Workspace Profile Preview</div>
                      <div className="text-xs text-[#A1A1AA]">Update your workspace logo abbreviation and details below.</div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">Workspace Name</label>
                    <input 
                      type="text" 
                      value={workspaceName}
                      disabled={!isAdmin}
                      onChange={e => setWorkspaceName(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none disabled:opacity-50" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">Workspace Logo Abbreviation / Text</label>
                    <input 
                      type="text" 
                      placeholder="e.g. AC for Acme"
                      value={workspaceLogo}
                      maxLength={4}
                      disabled={!isAdmin}
                      onChange={e => setWorkspaceLogo(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none disabled:opacity-50" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">Workspace Description</label>
                    <textarea 
                      rows={3}
                      placeholder="Brief description of the workspace purpose..."
                      value={workspaceDescription}
                      disabled={!isAdmin}
                      onChange={e => setWorkspaceDescription(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none resize-none disabled:opacity-50" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">Workspace ID</label>
                    <input 
                      type="text" 
                      value={workspaceId}
                      readOnly
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#71717A] opacity-70 cursor-not-allowed focus:outline-none font-mono" 
                    />
                  </div>

                  <div className="flex gap-4 mb-4">
                    <div className="bg-[#131313] border border-[#2A2A2A] rounded-xl p-4 flex-1">
                      <div className="text-[#A1A1AA] text-xs mb-1 uppercase tracking-wider font-semibold">Total Users</div>
                      <div className="text-2xl font-bold text-[#FAFAFA]">{stats.users}</div>
                    </div>
                    <div className="bg-[#131313] border border-[#2A2A2A] rounded-xl p-4 flex-1">
                      <div className="text-[#A1A1AA] text-xs mb-1 uppercase tracking-wider font-semibold">Total Feedback</div>
                      <div className="text-2xl font-bold text-[#FAFAFA]">{stats.feedback}</div>
                    </div>
                  </div>
                  
                  {isAdmin && (
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={saveWorkspace}
                        disabled={wsSaving || workspaceName.trim().length < 2}
                        className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[10px] px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-70"
                      >
                        {wsSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                      {wsStatus === 'success' && <span className="text-[#16A34A] text-sm flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Saved!</span>}
                      {wsStatus === 'error' && <span className="text-[#DC2626] text-sm flex items-center gap-1"><AlertTriangle className="w-4 h-4"/> {wsError}</span>}
                    </div>
                  )}
                </div>
              </section>

              {/* Change Password */}
              <section className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-[#FAFAFA]">Change Password</h2>
                  <p className="text-sm text-[#A1A1AA]">Ensure your account is using a strong password.</p>
                </div>
                <div className="max-w-md space-y-4">
                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">Current Password</label>
                    <input 
                      type="password" 
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-[#A1A1AA] mb-1.5">Confirm Password</label>
                    <input 
                      type="password" 
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none" 
                    />
                  </div>
                  <div className="flex items-center gap-4 pt-2">
                    <button 
                      onClick={changePassword}
                      disabled={pwdSaving || !currentPassword || !newPassword || newPassword.length < 8 || !confirmPassword}
                      className="border border-[#2A2A2A] text-[#FAFAFA] bg-[#1F1F1F] rounded-[10px] px-4 py-2 text-sm font-medium hover:bg-[#2A2A2A] transition-colors disabled:opacity-50"
                    >
                      {pwdSaving ? 'Updating...' : 'Update Password'}
                    </button>
                    {pwdStatus === 'success' && <span className="text-[#16A34A] text-sm flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Updated!</span>}
                    {pwdStatus === 'error' && <span className="text-[#DC2626] text-sm flex items-center gap-1"><AlertTriangle className="w-4 h-4"/> {pwdError}</span>}
                  </div>
                </div>
              </section>

              {/* Danger Zone */}
              {isAdmin && (
                <section className="border border-[#DC2626]/20 bg-[#DC2626]/5 rounded-[18px] p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-[#DC2626] flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" /> Danger Zone
                      </h2>
                      <p className="text-sm text-[#DC2626]/70 mt-1 max-w-lg">
                        Once you delete a workspace, there is no going back. Please be certain. All feedback, models, and data will be permanently wiped.
                      </p>
                    </div>
                    <button 
                      onClick={() => setShowDeleteModal(true)}
                      className="bg-[#DC2626] text-white rounded-[10px] px-4 py-2.5 text-sm font-medium hover:bg-[#b91c1c] transition-colors whitespace-nowrap"
                    >
                      Delete Workspace
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="animate-in fade-in slide-in-from-bottom-4">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-[#FAFAFA]">Integrations</h2>
                <p className="text-sm text-[#A1A1AA]">Connect Loop AI with your existing tools.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {integrations.map(integ => (
                  <div key={integ.id} className="bg-[#181818] border border-[#2A2A2A] rounded-[14px] p-5 flex items-start gap-4 hover:border-[#3B3B3B] transition-colors">
                    <div className="w-12 h-12 rounded-[10px] bg-[#1F1F1F] flex items-center justify-center shrink-0 border border-[#2A2A2A]">
                      <span className="text-[#A1A1AA] font-bold text-lg">{integ.name[0]}</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium text-[#FAFAFA]">{integ.name}</h3>
                        {integ.comingSoon && (
                          <span className="text-[10px] uppercase font-bold text-[#A1A1AA] bg-[#2A2A2A] px-2 py-0.5 rounded-full">Soon</span>
                        )}
                      </div>
                      <p className="text-sm text-[#71717A] mb-4">{integ.description}</p>
                      
                      {!integ.comingSoon ? (
                        integ.connected ? (
                          <button disabled={!isAdmin} className="text-sm text-[#16A34A] flex items-center gap-1.5 font-medium disabled:opacity-50">
                            <CheckCircle2 className="w-4 h-4" /> Connected
                          </button>
                        ) : (
                          <button disabled={!isAdmin} className="text-xs text-[#FAFAFA] border border-[#2A2A2A] rounded-[8px] px-3 py-1.5 font-medium hover:bg-[#1F1F1F] transition-all disabled:opacity-50">
                            Connect Account
                          </button>
                        )
                      ) : (
                        <button disabled className="text-xs text-[#71717A] border border-[#2A2A2A] rounded-[8px] px-3 py-1.5 font-medium opacity-50 cursor-not-allowed">
                          Unavailable
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'apikeys' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
              <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-[#FAFAFA]">API Keys</h2>
                  <p className="text-sm text-[#A1A1AA]">Use API keys to push feedback directly from your app or terminal.</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#71717A] uppercase tracking-wider mb-2">Secret Key</label>
                    <div className="flex items-center gap-2 max-w-lg">
                      <div className="flex-1 bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 font-mono text-sm text-[#FAFAFA] select-all truncate">
                        {keyRevealed ? apiKey : apiKey.substring(0, 12) + '•'.repeat(24)}
                      </div>
                      <button 
                        onClick={() => setKeyRevealed(!keyRevealed)}
                        className="p-2.5 border border-[#2A2A2A] hover:bg-[#1F1F1F] text-[#A1A1AA] hover:text-[#FAFAFA] rounded-[10px] transition-colors"
                        title={keyRevealed ? 'Hide key' : 'Show key'}
                      >
                        {keyRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={copyKey}
                        className="p-2.5 border border-[#2A2A2A] hover:bg-[#1F1F1F] text-[#A1A1AA] hover:text-[#FAFAFA] rounded-[10px] transition-colors"
                        title="Copy key"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button 
                          onClick={() => setShowKeyConfirm(true)}
                          className="p-2.5 border border-[#2A2A2A] hover:bg-[#1F1F1F] text-[#A1A1AA] hover:text-[#FAFAFA] rounded-[10px] transition-colors"
                          title="Regenerate key"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* API Sample Documentation */}
              <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 space-y-4">
                <h3 className="text-sm font-semibold text-[#FAFAFA]">Quick Start Curl</h3>
                <pre className="bg-[#0A0A0A] border border-[#2A2A2A] p-4 rounded-xl text-xs text-[#A1A1AA] font-mono overflow-x-auto leading-relaxed">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'https://loop-ai.com'}/api/feedback \\
  -H "Authorization: Bearer ${apiKey}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "content": "This app is incredibly fast and intuitive!",
    "channel": "API Upload"
  }'`}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Workspace Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-start gap-3 mb-5">
              <div className="w-9 h-9 rounded-full bg-[#DC2626]/10 border border-[#DC2626]/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA]">Delete Workspace</h2>
                <p className="text-sm text-[#A1A1AA] mt-1">
                  This action is permanent and cannot be undone. To proceed, please type <span className="text-[#FAFAFA] font-semibold select-none">{workspaceName}</span> below.
                </p>
              </div>
            </div>
            <input 
              type="text"
              value={deleteConfirmName}
              onChange={e => setDeleteConfirmName(e.target.value)}
              placeholder="Type workspace name"
              className="w-full bg-[#111111] border border-[#2A2A2A] text-sm text-[#FAFAFA] rounded-[10px] px-3.5 py-2.5 mb-5 focus:border-[#3B3B3B] focus:outline-none"
            />
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => { setShowDeleteModal(false); setDeleteConfirmName(''); }}
                className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all"
              >
                Cancel
              </button>
              <button 
                disabled={deleteConfirmName !== workspaceName}
                className="bg-[#DC2626] text-white rounded-[10px] px-4 py-2.5 text-sm font-medium hover:bg-[#b91c1c] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API Key Regeneration Confirm Modal */}
      {showKeyConfirm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-6 max-w-sm w-full shadow-2xl">
            <h2 className="text-base font-semibold text-[#FAFAFA] mb-2">Regenerate API Key?</h2>
            <p className="text-xs text-[#A1A1AA] mb-5 leading-relaxed">
              Your existing integration clients will stop working immediately until they are updated with the new token.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setShowKeyConfirm(false)}
                className="border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3.5 py-2 rounded-[8px] hover:bg-[#1F1F1F] transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={regenerateKey}
                className="bg-[#FAFAFA] text-[#0A0A0A] rounded-[8px] px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-all"
              >
                Regenerate key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
