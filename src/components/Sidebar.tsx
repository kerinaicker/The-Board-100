import React from 'react';
import {
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  FileText,
  Flame,
  History,
  LayoutDashboard,
  MessageSquare,
  Send,
  Settings,
  Swords,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { NavSection } from '../types/boardroom';
import { Board100Logo } from './Logo';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  hasActiveSession: boolean;
  demoMode: boolean;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
  { id: 'submit', label: 'Submit a Pitch', icon: Send },
  { id: 'boardroom', label: 'The AI Boardroom', icon: Cpu },
  { id: 'directory', label: 'Agent Directory', icon: Users },
  { id: 'debate', label: 'Debate Chamber', icon: MessageSquare },
  { id: 'shark-tank', label: 'AI Shark Tank', icon: Flame },
  { id: 'evolution', label: 'Idea Evolution', icon: TrendingUp },
  { id: 'simulator', label: 'Future Simulator', icon: Compass },
  { id: 'battle', label: 'Pitch Battle', icon: Swords },
  { id: 'reports', label: 'Executive Reports', icon: FileText },
  { id: 'history', label: 'Pitch History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About THE BOARD 100', icon: BookOpen },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  hasActiveSession,
  demoMode,
}) => {
  const handleSelect = (id: NavSection) => {
    onSelect(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col bg-[#101012] border-r border-[#D4AF37]/20 transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[78px]' : 'w-[272px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Top Brand Lockup */}
        <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-[#D4AF37]/15 min-h-[72px]">
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="flex items-center gap-3 text-left min-w-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] rounded-md"
          >
            <Board100Logo size={collapsed ? 40 : 42} showWordmark={!collapsed} compact={collapsed} />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#D4AF37]/25 text-[#C6A66B] hover:text-[#F1DCA7] hover:border-[#D4AF37]/50 transition-colors shrink-0"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] ${
                  isActive
                    ? 'bg-[#D4AF37]/12 text-[#F1DCA7] border border-[#D4AF37]/35 font-medium'
                    : 'text-[#929296] hover:text-[#F5F1E8] hover:bg-[#19191D]/70 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#D4AF37]' : 'text-[#C6A66B]/75'}`} />
                {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Attribution & Mode Clarity */}
        <div className="px-4 py-3.5 border-t border-[#D4AF37]/15 text-xs">
          {!collapsed ? (
            <div className="space-y-1.5">
              {demoMode && (
                <div className="text-[11px] text-[#D9A441] font-medium">
                  Demonstration Mode Enabled
                </div>
              )}
              {hasActiveSession && !demoMode && (
                <div className="text-[11px] text-[#C6A66B]">
                  Active Boardroom Dossier Loaded
                </div>
              )}
              <div className="text-[11px] text-[#929296] leading-snug">
                Created by <span className="text-[#F1DCA7]">Kerissa Naicker</span>
              </div>
            </div>
          ) : (
            <div className="flex justify-center" title="Conceived & Created by Kerissa Naicker">
              <Award className="w-4 h-4 text-[#C6A66B]" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
