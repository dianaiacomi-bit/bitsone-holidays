import React, { useState, useRef, useEffect } from 'react';
import { UserRole, Employee } from '../types/holiday';
import { Home, LogOut } from 'lucide-react';

interface AppHeaderProps {
  currentPage: 'myleaves' | 'requests' | 'employees' | 'reports';
  onSelectPage: (page: 'myleaves' | 'requests' | 'employees' | 'reports') => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  currentUser: Employee;
  onOpenAddLeave?: () => void;
  onOpenAdjustLeaves?: () => void;
  onBackToHub: () => void;
  teamLeadScope?: '1team' | '3teams';
  onTeamLeadScopeChange?: (scope: '1team' | '3teams') => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentPage,
  onSelectPage,
  currentRole,
  onChangeRole,
  currentUser,
  onBackToHub,
  teamLeadScope = '1team',
  onTeamLeadScopeChange,
}) => {
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  // Close avatar dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (avatarRef.current && !avatarRef.current.contains(event.target as Node)) {
        setIsAvatarMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initials for avatar
  const initials = currentUser.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);

  const isSimpleUser = currentRole === 'employee';

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
      {/* 1. Prototype Testing Bar */}
      <div className="bg-[#111827] text-gray-300 text-[11px] px-4 py-1.5 flex flex-wrap items-center justify-between border-b border-gray-800">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="font-semibold text-white">Role Testing:</span>
          <span className="text-gray-300">
            Active as <strong className="text-white font-semibold">{currentUser.name}</strong> ({currentRole === 'superadmin' ? 'SUPER ADMIN' : currentRole === 'lead' ? 'TEAM LEAD' : 'SIMPLE USER'})
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-gray-400 mr-1">Switch Role:</span>
          <button
            onClick={() => onChangeRole('superadmin')}
            className={`px-2.5 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
              currentRole === 'superadmin'
                ? 'bg-[#E31B23] text-white'
                : 'text-gray-300 hover:text-white hover:bg-gray-800'
            }`}
          >
            Super Admin
          </button>
          <button
            onClick={() => onChangeRole('lead')}
            className={`px-2.5 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
              currentRole === 'lead'
                ? 'bg-[#E31B23] text-white'
                : 'text-gray-300 hover:text-white hover:bg-gray-800'
            }`}
          >
            Team Lead
          </button>
          <button
            onClick={() => onChangeRole('employee')}
            className={`px-2.5 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
              currentRole === 'employee'
                ? 'bg-[#E31B23] text-white'
                : 'text-gray-300 hover:text-white hover:bg-gray-800'
            }`}
          >
            Simple User
          </button>

          {/* Secondary toggle for Team Lead only: 1 team / 3 teams */}
          {currentRole === 'lead' && (
            <div className="flex items-center gap-1 ml-2 pl-2 sm:ml-3 sm:pl-3 border-l border-gray-700">
              <span className="text-gray-400 mr-1">Teams:</span>
              <button
                onClick={() => onTeamLeadScopeChange?.('1team')}
                className={`px-2.5 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                  teamLeadScope === '1team'
                    ? 'bg-white text-[#111827]'
                    : 'text-gray-300 hover:text-white hover:bg-gray-800'
                }`}
              >
                1 team
              </button>
              <button
                onClick={() => onTeamLeadScopeChange?.('3teams')}
                className={`px-2.5 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                  teamLeadScope === '3teams'
                    ? 'bg-white text-[#111827]'
                    : 'text-gray-300 hover:text-white hover:bg-gray-800'
                }`}
              >
                3 teams
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Main Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Back to Hub + BitStone Holidays */}
        <div className="flex items-center gap-5">
          <button
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#111827] transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>HUB</span>
          </button>

          <div className="h-5 w-px bg-gray-200" />

          <span className="text-lg font-bold text-[#111827] tracking-tight whitespace-nowrap">
            BitStone Holidays
          </span>
        </div>

        {/* Center: Page Navigation */}
        {!isSimpleUser && (
          <nav className="hidden md:flex items-center gap-8 h-full">
            {/* 1. My leaves */}
            <button
              onClick={() => onSelectPage('myleaves')}
              className={`h-full text-xs font-semibold flex items-center transition-colors relative cursor-pointer ${
                currentPage === 'myleaves'
                  ? 'text-[#111827] border-b-2 border-[#E31B23]'
                  : 'text-gray-500 hover:text-[#111827] border-b-2 border-transparent'
              }`}
            >
              My leaves
            </button>

            {/* 2. Requests */}
            <button
              onClick={() => onSelectPage('requests')}
              className={`h-full text-xs font-semibold flex items-center transition-colors relative cursor-pointer ${
                currentPage === 'requests'
                  ? 'text-[#111827] border-b-2 border-[#E31B23]'
                  : 'text-gray-500 hover:text-[#111827] border-b-2 border-transparent'
              }`}
            >
              Requests
            </button>

            {/* 3. Employees / My team(s) */}
            <button
              onClick={() => onSelectPage('employees')}
              className={`h-full text-xs font-semibold flex items-center transition-colors relative cursor-pointer ${
                currentPage === 'employees'
                  ? 'text-[#111827] border-b-2 border-[#E31B23]'
                  : 'text-gray-500 hover:text-[#111827] border-b-2 border-transparent'
              }`}
            >
              {currentRole === 'lead' ? 'My team(s)' : 'Employees'}
            </button>

            {/* 4. Reports (Super Admin only) */}
            {currentRole === 'superadmin' && (
              <button
                onClick={() => onSelectPage('reports')}
                className={`h-full text-xs font-semibold flex items-center transition-colors relative cursor-pointer ${
                  currentPage === 'reports'
                    ? 'text-[#111827] border-b-2 border-[#E31B23]'
                    : 'text-gray-500 hover:text-[#111827] border-b-2 border-transparent'
                }`}
              >
                Reports
              </button>
            )}
          </nav>
        )}

        {/* Right side: Avatar only */}
        <div className="flex items-center gap-3">
          <div className="relative pl-1" ref={avatarRef}>
            <button
              onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
              className="w-9 h-9 rounded-full bg-[#111827] text-white hover:ring-2 hover:ring-[#E31B23] focus:outline-none focus:ring-2 focus:ring-[#E31B23] flex items-center justify-center text-xs font-bold transition-all tracking-wider cursor-pointer"
              title="User profile"
            >
              {initials}
            </button>

            {/* Dropdown menu showing: full name, email address, and a Logout item */}
            {isAvatarMenuOpen && (
              <div
                className="absolute right-0 top-full mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-lg py-2 z-50"
              >
                <div className="px-4 py-2 border-b border-gray-100">
                  <div className="text-xs font-bold text-[#111827]">
                    {currentUser.name}
                  </div>
                  <div className="text-[11px] text-gray-500 truncate mt-0.5">
                    {currentUser.email}
                  </div>
                </div>

                <div className="p-1">
                  <button
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      onBackToHub();
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors font-medium cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-gray-500" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile nav for smaller screens (hidden for Simple User) */}
      {!isSimpleUser && (
        <div className="md:hidden flex items-center justify-around border-t border-gray-200 bg-gray-50 text-xs font-semibold text-[#111827]">
          <button
            onClick={() => onSelectPage('myleaves')}
            className={`py-2 px-3 transition-colors ${
              currentPage === 'myleaves' ? 'border-b-2 border-[#E31B23] font-bold text-[#111827]' : 'text-gray-500'
            }`}
          >
            My leaves
          </button>
          <button
            onClick={() => onSelectPage('requests')}
            className={`py-2 px-3 transition-colors ${
              currentPage === 'requests' ? 'border-b-2 border-[#E31B23] font-bold text-[#111827]' : 'text-gray-500'
            }`}
          >
            Requests
          </button>
          <button
            onClick={() => onSelectPage('employees')}
            className={`py-2 px-3 transition-colors ${
              currentPage === 'employees' ? 'border-b-2 border-[#E31B23] font-bold text-[#111827]' : 'text-gray-500'
            }`}
          >
            {currentRole === 'lead' ? 'My team(s)' : 'Employees'}
          </button>
          {currentRole === 'superadmin' && (
            <button
              onClick={() => onSelectPage('reports')}
              className={`py-2 px-3 transition-colors ${
                currentPage === 'reports' ? 'border-b-2 border-[#E31B23] font-bold text-[#111827]' : 'text-gray-500'
              }`}
            >
              Reports
            </button>
          )}
        </div>
      )}
    </header>
  );
};
