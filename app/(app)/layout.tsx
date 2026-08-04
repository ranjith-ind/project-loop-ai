'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutGrid, Inbox, BarChart2, Tag, Sparkles, FileText,
  Users, Settings, Activity, LogOut,
  Command, Search
} from 'lucide-react';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { UserContext, type UserSession } from '@/lib/user-context';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    // Simulate auth check
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          router.push('/login');
        }
      } catch (error) {
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error(e);
    }
    router.push('/login');
  };

  const [switchingRole, setSwitchingRole] = useState(false);

  const handleSwitchRole = async (newRole: 'ADMIN' | 'ANALYST' | 'VIEWER') => {
    if (!user || newRole === user.role || switchingRole) return;
    setSwitchingRole(true);
    try {
      const res = await fetch('/api/auth/switch-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        // Refresh so server-side role guards and nav items re-evaluate
        router.refresh();
      }
    } catch (e) {
      console.error('Role switch failed', e);
    } finally {
      setSwitchingRole(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#2A2A2A] border-t-[#FAFAFA] animate-spin mb-4" />
        <span className="text-[#FAFAFA] font-display font-semibold tracking-wider">LOOP</span>
      </div>
    );
  }

  if (!user && !loading) {
    return null;
  }

  // At this point loading is done and user is non-null
  if (!user) return null;

  const mainNav = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { label: 'Inbox', href: '/inbox', icon: Inbox },
    { label: 'Analytics', href: '/analytics', icon: BarChart2 },
    { label: 'Themes', href: '/themes', icon: Tag },
    { label: 'Ask LOOP', href: '/ask', icon: Sparkles },
    { label: 'Reports', href: '/reports', icon: FileText },
  ];

  const platformNav = [
    { label: 'Users', href: '/users', icon: Users, adminOnly: true },
    { label: 'Settings', href: '/settings', icon: Settings },
    { label: 'Audit Logs', href: '/audit-logs', icon: Activity, adminOnly: true },
  ];

  return (
    <UserContext.Provider value={user}>
      <div className="min-h-screen flex bg-[#0A0A0A]">
        {/* Sidebar */}
        <aside className="fixed left-0 top-0 bottom-0 w-[240px] bg-[#131313] border-r border-[#2A2A2A] flex flex-col z-50">
          
          {/* Brand */}
          <div className="p-5 border-b border-[#222222] flex items-center">
            <div className="w-7 h-7 bg-white rounded-[6px] flex items-center justify-center flex-shrink-0">
              <span className="text-black text-sm font-bold leading-none">L</span>
            </div>
            <div className="flex flex-col ml-2.5 overflow-hidden">
              <span className="text-base font-semibold text-[#FAFAFA] font-display leading-tight truncate">LOOP</span>
              <span className="text-[11px] text-[#71717A] uppercase tracking-widest truncate">{user.workspaceName}</span>
            </div>
          </div>

          {/* Nav Area */}
          <div className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5 custom-scrollbar">
            {/* Search/Command Hint */}
            <div className="px-2 mb-4">
              <div 
                onClick={() => setCommandPaletteOpen(true)}
                role="button"
                tabIndex={0}
                aria-label="Open command palette"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setCommandPaletteOpen(true);
                  }
                }}
                className="flex items-center justify-between bg-[#111111] border border-[#2A2A2A] rounded-[8px] px-3 py-1.5 text-[#71717A] cursor-pointer hover:border-[#3B3B3B] hover:text-[#FAFAFA] transition-colors focus:outline-none focus:ring-1 focus:ring-white"
              >
                <div className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5" />
                  <span className="text-xs">Search</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <Command className="w-3 h-3" />
                  <span className="text-[10px]">K</span>
                </div>
              </div>
            </div>

            <div className="text-[10px] font-medium text-[#71717A] uppercase tracking-widest px-2 mb-1 mt-5 first:mt-0">
              MAIN
            </div>
            {mainNav.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div className={`flex items-center gap-3 px-3 py-2 rounded-[10px] text-sm cursor-pointer transition-all duration-200 ${
                    isActive 
                      ? 'bg-[#FAFAFA] text-[#0A0A0A] font-medium' 
                      : 'text-[#71717A] hover:bg-[#1F1F1F] hover:text-[#FAFAFA]'
                  }`}>
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}

            <div className="text-[10px] font-medium text-[#71717A] uppercase tracking-widest px-2 mb-1 mt-6">
              PLATFORM
            </div>
            {platformNav.map((item) => {
              if (item.adminOnly && user.role !== 'ADMIN') return null;
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div className={`flex items-center gap-3 px-3 py-2 rounded-[10px] text-sm cursor-pointer transition-all duration-200 ${
                    isActive 
                      ? 'bg-[#FAFAFA] text-[#0A0A0A] font-medium' 
                      : 'text-[#71717A] hover:bg-[#1F1F1F] hover:text-[#FAFAFA]'
                  }`}>
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* User Section */}
          <div className="p-4 border-t border-[#222222]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 overflow-hidden">
                <Link href="/profile" title="View Profile" className="w-8 h-8 rounded-full bg-[#1F1F1F] border border-[#2A2A2A] flex items-center justify-center text-xs font-medium text-[#A1A1AA] flex-shrink-0 hover:border-[#3B3B3B] hover:text-[#FAFAFA] transition-colors">
                  {user.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </Link>
                <div className="flex flex-col overflow-hidden gap-0.5">
                  <Link href="/profile" title="View Profile" className="text-sm font-medium text-[#FAFAFA] truncate hover:underline">
                    {user.name}
                  </Link>
                  {/* Demo Role Switcher — changes role instantly without logging out */}
                  <select
                    value={user.role}
                    onChange={(e) => handleSwitchRole(e.target.value as 'ADMIN' | 'ANALYST' | 'VIEWER')}
                    disabled={switchingRole}
                    title="Switch demo role"
                    className="text-[10px] text-[#71717A] uppercase bg-transparent border-none outline-none cursor-pointer hover:text-[#FAFAFA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed w-full"
                  >
                    <option value="ADMIN" className="bg-[#181818] text-[#FAFAFA] normal-case text-xs">Admin</option>
                    <option value="ANALYST" className="bg-[#181818] text-[#FAFAFA] normal-case text-xs">Analyst</option>
                    <option value="VIEWER" className="bg-[#181818] text-[#FAFAFA] normal-case text-xs">Viewer</option>
                  </select>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="text-[#71717A] hover:text-[#FAFAFA] p-1.5 rounded-md hover:bg-[#1F1F1F] transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 ml-[240px] flex flex-col min-h-screen relative">
          {children}
        </main>

        <CommandPalette 
          open={commandPaletteOpen} 
          onClose={() => setCommandPaletteOpen(false)} 
        />
      </div>
    </UserContext.Provider>
  );
}
