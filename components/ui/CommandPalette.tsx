'use client';
import React, { useEffect, useState } from 'react';
import { 
  Search, LayoutGrid, Inbox, BarChart2, Tag, 
  Sparkles, FileText, Users, Settings, User, Plus 
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export const useCommandPalette = () => {
  const [isOpen, setIsOpen] = useState(false);
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return { isOpen, setIsOpen };
};

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const items = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutGrid, shortcut: 'G D' },
  { label: 'Inbox', href: '/inbox', icon: Inbox, shortcut: 'G I' },
  { label: 'Analytics', href: '/analytics', icon: BarChart2, shortcut: 'G A' },
  { label: 'Themes', href: '/themes', icon: Tag, shortcut: 'G T' },
  { label: 'Ask LOOP', href: '/ask', icon: Sparkles, shortcut: 'G L' },
  { label: 'Reports', href: '/reports', icon: FileText, shortcut: 'G R' },
  { label: 'Users', href: '/users', icon: Users },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Add Feedback', action: 'add_feedback', icon: Plus },
  { label: 'Generate Report', href: '/reports', icon: FileText },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  const filteredItems = items.filter(item => 
    item.label.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [search]);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setSelectedIndex(0);
    }
  }, [open]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : prev));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredItems[selectedIndex];
        if (selected) {
          if (selected.href) {
            router.push(selected.href);
          } else if (selected.action) {
            console.log('Action triggered:', selected.action);
          }
          onClose();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, filteredItems, selectedIndex, onClose, router]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-50 flex items-start justify-center pt-24" onClick={onClose}>
      <div 
        className="w-full max-w-[560px] bg-[#131313] border border-[#2A2A2A] rounded-[14px] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center px-4 py-3 border-b border-[#222222]">
          <Search className="w-5 h-5 text-[#71717A] mr-3" />
          <input
            autoFocus
            className="w-full bg-transparent border-none text-[#FAFAFA] text-sm placeholder:text-[#71717A] focus:outline-none focus:ring-0"
            placeholder="Search pages, actions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="max-h-[320px] overflow-y-auto p-2">
          {filteredItems.length === 0 ? (
            <div className="text-center py-6 text-sm text-[#71717A]">No results found.</div>
          ) : (
            <>
              <div className="text-[10px] text-[#71717A] uppercase tracking-widest px-3 py-1.5 font-medium">Suggestions</div>
              {filteredItems.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-[8px] cursor-pointer group
                    ${index === selectedIndex ? 'bg-[#1F1F1F]' : 'hover:bg-[#1F1F1F]'}`}
                  onClick={() => {
                    if (item.href) router.push(item.href);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <item.icon className={`w-4 h-4 ${index === selectedIndex ? 'text-[#A1A1AA]' : 'text-[#71717A] group-hover:text-[#A1A1AA]'}`} />
                  <span className={`text-sm ${index === selectedIndex ? 'text-[#FAFAFA]' : 'text-[#A1A1AA] group-hover:text-[#FAFAFA]'}`}>
                    {item.label}
                  </span>
                  {item.shortcut && (
                    <span className="ml-auto text-[11px] text-[#71717A] font-mono bg-[#222222] px-1.5 py-0.5 rounded">
                      {item.shortcut}
                    </span>
                  )}
                </div>
              ))}
            </>
          )}
        </div>

        <div className="border-t border-[#222222] px-4 py-2.5 flex items-center gap-4 text-[11px] text-[#71717A]">
          <span className="flex items-center gap-1">
            <span className="bg-[#222222] rounded px-1 text-[10px]">&uarr;&darr;</span> to navigate
          </span>
          <span className="flex items-center gap-1">
            <span className="bg-[#222222] rounded px-1 text-[10px]">&#9166;</span> to select
          </span>
          <span className="flex items-center gap-1">
            <span className="bg-[#222222] rounded px-1 text-[10px]">esc</span> to close
          </span>
        </div>
      </div>
    </div>
  );
};
