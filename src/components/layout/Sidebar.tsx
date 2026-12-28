import {
  LayoutGrid,
  MapPin,
  CalendarDays,
  CloudSun,
  Wallet,
  Bot,
  LogOut,
  Sprout,
  Eye,
  X,
} from 'lucide-react';
import type { NavPage } from '../../types/agrovana';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  onOpenPreview: () => void;
  onLogout: () => void;
  pendingProposalCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavPage; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'farms', label: 'Manajemen Lahan', icon: MapPin },
  { id: 'schedule', label: 'Jadwal & Siklus', icon: CalendarDays },
  { id: 'weather', label: 'Cuaca & Iklim', icon: CloudSun },
  { id: 'budget', label: 'Anggaran Tani', icon: Wallet },
  { id: 'assistant', label: 'AI Assistant', icon: Bot },
];

export function Sidebar({
  activePage,
  onNavigate,
  onOpenPreview,
  onLogout,
  pendingProposalCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const content = (
    <aside className="flex flex-col h-full w-60 bg-white border-r border-[#e0e8f0] select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#e0e8f0]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#16a34a] text-white flex items-center justify-center shadow-xs">
            <Sprout className="w-4.5 h-4.5" />
          </div>
          <span className="text-base font-semibold tracking-tight">
            <span className="text-[#16a34a]">Agro</span>
            <span className="text-[#101318]">vana</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[#64758c] hover:bg-[#f5f6f7]"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`relative w-full flex items-center justify-between px-5 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-[#edfdf4] text-[#16a34a] font-medium'
                  : 'text-[#64758c] hover:bg-[#f8fafc] hover:text-[#101318]'
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#16a34a] rounded-r" />
              )}
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'assistant' && pendingProposalCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#16a34a] text-white">
                  {pendingProposalCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#e0e8f0]">
          <button
            type="button"
            onClick={() => {
              onOpenPreview();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-5 py-2.5 text-sm text-[#64758c] hover:bg-[#f8fafc] hover:text-[#101318] transition-colors"
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span>Preview Publik</span>
          </button>
        </div>
      </nav>

      {/* Footer Logout */}
      <div className="p-3 border-t border-[#e0e8f0]">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[#64758c] hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
