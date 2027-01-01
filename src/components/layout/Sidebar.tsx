import { useState } from 'react';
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
  PanelLeftClose,
  PanelLeftOpen,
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
  const [collapsed, setCollapsed] = useState(false);

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const renderSidebar = (isMobileDrawer: boolean) => {
    const isIconOnly = !isMobileDrawer && collapsed;

    return (
      <aside
        className={`flex flex-col h-full bg-white border-r border-[#e5e7eb] select-none transition-all duration-200 ${
          isIconOnly ? 'w-[68px]' : 'w-60'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-[#e5e7eb] ${
            isIconOnly ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2e9d5b] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sprout className="w-4.5 h-4.5" />
            </div>
            {!isIconOnly && (
              <span className="text-base font-semibold tracking-tight truncate">
                <span className="text-[#2e9d5b]">Agro</span>
                <span className="text-[#111827]">vana</span>
              </span>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-[#6b7280] hover:bg-[#f3f4f6]"
              aria-label="Tutup menu"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !isIconOnly && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                className="p-1.5 rounded-lg text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] transition-colors"
                title="Mode Ikon Saja"
                aria-label="Kecilkan sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Links */}
        <nav className={`flex-1 py-4 space-y-1.5 overflow-y-auto ${isIconOnly ? 'px-2.5' : 'px-3'}`}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={isIconOnly ? item.label : undefined}
                className={`relative w-full flex items-center rounded-xl text-sm transition-colors ${
                  isIconOnly
                    ? 'justify-center h-11'
                    : 'justify-between px-3.5 py-2.5'
                } ${
                  isActive
                    ? isIconOnly
                      ? 'bg-white border border-[#2e9d5b]/50 text-[#2e9d5b] shadow-xs'
                      : 'bg-[#f3f5f7] text-[#111827] font-semibold border border-[#e5e7eb]'
                    : 'text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isIconOnly && <span>{item.label}</span>}
                </span>

                {item.id === 'assistant' && pendingProposalCount > 0 && (
                  <span
                    className={`${
                      isIconOnly
                        ? 'absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#22c55e]'
                        : 'px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#22c55e] text-[#111827]'
                    }`}
                  >
                    {!isIconOnly && pendingProposalCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => {
                onOpenPreview();
                onCloseMobile();
              }}
              title={isIconOnly ? 'Preview Publik' : undefined}
              className={`w-full flex items-center rounded-xl text-sm text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] transition-colors ${
                isIconOnly ? 'justify-center h-11' : 'gap-3 px-3.5 py-2.5'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" />
              {!isIconOnly && <span>Preview Publik</span>}
            </button>
          </div>
        </nav>

        {/* Footer Expand + Logout */}
        <div className={`p-2.5 border-t border-[#e5e7eb] space-y-1`}>
          {!isMobileDrawer && isIconOnly && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Perluas Sidebar"
              className="w-full h-10 flex items-center justify-center rounded-xl text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            title={isIconOnly ? 'Keluar' : undefined}
            className={`w-full flex items-center rounded-xl text-sm text-[#6b7280] hover:bg-red-50 hover:text-red-600 transition-colors ${
              isIconOnly ? 'justify-center h-10' : 'gap-3 px-3.5 py-2'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isIconOnly && <span>Keluar</span>}
          </button>
        </div>
      </aside>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden lg:block shrink-0 h-screen sticky top-0">
        {renderSidebar(false)}
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{renderSidebar(true)}</div>
        </div>
      )}
    </>
  );
}
