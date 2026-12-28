import { Search, Bell, ChevronDown, Menu } from 'lucide-react';

interface TopBarProps {
  userName: string;
  userEmail: string;
  isDemoMode: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  pendingProposalCount: number;
  onOpenNotifications: () => void;
  onOpenMobileMenu: () => void;
}

export function TopBar({
  userName,
  userEmail,
  isDemoMode,
  searchQuery,
  onSearchChange,
  pendingProposalCount,
  onOpenNotifications,
  onOpenMobileMenu,
}: TopBarProps) {
  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-16 bg-white border-b border-[#e0e8f0] px-4 lg:px-7 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-[#cfdbe7] text-[#64758c] hover:bg-[#f8fafc]"
          aria-label="Buka navigasi"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8395ac] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari lahan, kegiatan, atau varietas..."
            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#cfdbe7] rounded-md text-[#101318] placeholder:text-[#8395ac] focus:outline-none focus:border-[#16a34a]"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        {isDemoMode && (
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#edfdf4] text-[#16a34a] border border-[#bbf7d0]">
            Mode Demo (Simulasi)
          </span>
        )}

        <button
          type="button"
          onClick={onOpenNotifications}
          className="relative w-9 h-9 rounded-full border border-[#cfdbe7] bg-white flex items-center justify-center text-[#64758c] hover:bg-[#f8fafc] transition-colors"
          title="Lihat usulan jadwal AI"
        >
          <Bell className="w-4 h-4" />
          {pendingProposalCount > 0 && (
            <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#16a34a] ring-2 ring-white" />
          )}
        </button>

        <div className="hidden sm:block h-6 w-px bg-[#e4ecf4]" />

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#16a34a]/10 text-[#16a34a] font-semibold text-xs flex items-center justify-center border border-[#16a34a]/20">
            {initials || 'AG'}
          </div>
          <div className="hidden md:block leading-tight">
            <p className="text-sm font-medium text-[#101318]">{userName}</p>
            <p className="text-xs text-[#64758c]">{userEmail}</p>
          </div>
          <ChevronDown className="hidden md:block w-3.5 h-3.5 text-[#64758c]" />
        </div>
      </div>
    </header>
  );
}
