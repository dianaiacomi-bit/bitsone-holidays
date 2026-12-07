import React, { useState, useMemo, useEffect } from 'react';
import { LeaveRequest, Employee, UserRole, RequestStatus, Team } from '../types/holiday';
import { formatDisplayDate } from '../utils/dateUtils';
import { Calendar as CalendarIcon, Search, MoreVertical, Check, X, Download, Trash2, Ban } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface RequestsPageProps {
  requests: LeaveRequest[];
  employees: Employee[];
  teams: Team[];
  userRole: UserRole;
  currentUser: Employee;
  teamLeadScope?: '1team' | '3teams';
  onApprove: (id: string) => void;
  onDeny: (id: string) => void;
  onDelete?: (id: string) => void;
  onCancelRequest?: (id: string) => void;
  onOpenCalendar: () => void;
  onDownloadPdf: (req: LeaveRequest) => void;
}

export const RequestsPage: React.FC<RequestsPageProps> = ({
  requests,
  employees,
  teams,
  userRole,
  currentUser,
  teamLeadScope = '1team',
  onApprove,
  onDeny,
  onDelete,
  onCancelRequest,
  onOpenCalendar,
  onDownloadPdf,
}) => {
  // Led teams for the team lead
  const leadTeams = useMemo(() => {
    if (userRole !== 'lead') return [];
    if (teamLeadScope === '1team') {
      return teams.filter((t) => t.id === currentUser.teamId);
    }
    const ledTeamNames = currentUser.teams || ['.NET', 'Devops', 'Curaden'];
    return teams.filter((t) => ledTeamNames.includes(t.name) || t.id === currentUser.teamId);
  }, [userRole, teamLeadScope, teams, currentUser]);

  const hasMultipleTeams = userRole === 'lead' && leadTeams.length > 1;
  const isSingleTeamLead = userRole === 'lead' && leadTeams.length <= 1;

  // Default tab is ALL
  const [activeTab, setActiveTab] = useState<RequestStatus | 'all'>('all');

  // Filters default to 2026, Oct (current month), and All Teams
  const [selectedYear, setSelectedYear] = useState<string>('2026');
  const [selectedMonth, setSelectedMonth] = useState<string>('10');
  const [selectedTeam, setSelectedTeam] = useState<string>(() => {
    if (userRole === 'lead') {
      return teamLeadScope === '1team' ? currentUser.teamId : 'all';
    }
    return 'all';
  });
  const [employeeSearch, setEmployeeSearch] = useState<string>('');

  // Row 3-dots menu open state
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    if (userRole === 'lead') {
      if (teamLeadScope === '1team') {
        setSelectedTeam(currentUser.teamId);
      } else {
        setSelectedTeam('all');
      }
    }
  }, [userRole, teamLeadScope, currentUser.teamId]);

  useEffect(() => {
    const handleOutsideClick = () => {
      setOpenMenuId(null);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const scopedRequests = useMemo(() => {
    return requests.filter((r) => {
      if (userRole === 'lead') {
        if (teamLeadScope === '1team') {
          return r.teamId === currentUser.teamId;
        }
        const leadTeamIds = leadTeams.map((t) => t.id);
        return leadTeamIds.includes(r.teamId);
      }
      return true;
    });
  }, [requests, userRole, currentUser.teamId, teamLeadScope, leadTeams]);

  const filteredRequests = useMemo(() => {
    const list = scopedRequests.filter((r) => {
      const matchesTab = activeTab === 'all' ? true : r.status === activeTab;
      const matchesYear =
        selectedYear === 'all' || r.startDate.startsWith(selectedYear);
      const matchesMonth =
        selectedMonth === 'all' || r.startDate.substring(5, 7) === selectedMonth;
      const matchesTeam =
        selectedTeam === 'all' || r.teamId === selectedTeam;
      const matchesSearch =
        employeeSearch.trim() === '' ||
        r.employeeName.toLowerCase().includes(employeeSearch.toLowerCase());

      return matchesTab && matchesYear && matchesMonth && matchesTeam && matchesSearch;
    });

    if (activeTab === 'all') {
      return [...list].sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (a.status !== 'pending' && b.status === 'pending') return 1;
        return 0;
      });
    }

    return list;
  }, [
    scopedRequests,
    activeTab,
    selectedYear,
    selectedMonth,
    selectedTeam,
    employeeSearch,
  ]);

  const pendingCount = scopedRequests.filter((r) => r.status === 'pending').length;
  const isSuperAdmin = userRole === 'superadmin';

  return (
    <div className="space-y-4">
      {/* Title Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#111827]">
          Requests
        </h1>

        <div className="flex items-center gap-2.5">
          {/* Search employee input */}
          <div className="relative w-56 sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search employee..."
              value={employeeSearch}
              onChange={(e) => setEmployeeSearch(e.target.value)}
              className="w-full h-9 text-xs pl-8 pr-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] text-[#111827] placeholder:text-gray-400 shadow-2xs transition-colors"
            />
          </div>

          {/* Show Calendar button (hidden for now) */}
          <button
            onClick={onOpenCalendar}
            className="hidden h-9 items-center gap-1.5 px-3.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 rounded-lg transition-colors shadow-2xs whitespace-nowrap"
          >
            <CalendarIcon className="w-3.5 h-3.5 text-gray-500" />
            <span>Show calendar</span>
          </button>
        </div>
      </div>

      {/* Tabs on left, Filters on right directly on the page surface with a thin bottom border divider */}
      <div className="border-b border-gray-200 pb-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Filter Tabs */}
        <div className="flex items-center gap-1 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('all')}
            className={`h-8 px-3 rounded-lg transition-colors inline-flex items-center cursor-pointer ${
              activeTab === 'all'
                ? 'bg-gray-200/80 text-[#111827]'
                : 'text-gray-500 hover:text-[#111827] hover:bg-gray-100'
            }`}
          >
            All
          </button>

          <button
            onClick={() => setActiveTab('pending')}
            className={`h-8 px-3 rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'pending'
                ? 'bg-gray-200/80 text-[#111827]'
                : 'text-gray-500 hover:text-[#111827] hover:bg-gray-100'
            }`}
          >
            <span>Pending</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E31B23] text-white leading-none">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('approved')}
            className={`h-8 px-3 rounded-lg transition-colors inline-flex items-center cursor-pointer ${
              activeTab === 'approved'
                ? 'bg-gray-200/80 text-[#111827]'
                : 'text-gray-500 hover:text-[#111827] hover:bg-gray-100'
            }`}
          >
            Approved
          </button>

          <button
            onClick={() => setActiveTab('declined')}
            className={`h-8 px-3 rounded-lg transition-colors inline-flex items-center cursor-pointer ${
              activeTab === 'declined'
                ? 'bg-gray-200/80 text-[#111827]'
                : 'text-gray-500 hover:text-[#111827] hover:bg-gray-100'
            }`}
          >
            Declined
          </button>
        </div>

        {/* Right: Filters */}
        <div className="flex items-center gap-2 text-xs">
          <CustomSelect
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-[88px] h-8"
          >
            <option value="all">All</option>
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </CustomSelect>

          <CustomSelect
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-[88px] h-8"
          >
            <option value="all">All</option>
            <option value="01">Jan</option>
            <option value="02">Feb</option>
            <option value="03">Mar</option>
            <option value="04">Apr</option>
            <option value="05">May</option>
            <option value="06">Jun</option>
            <option value="07">Jul</option>
            <option value="08">Aug</option>
            <option value="09">Sep</option>
            <option value="10">Oct</option>
            <option value="11">Nov</option>
            <option value="12">Dec</option>
          </CustomSelect>

          <CustomSelect
            value={isSingleTeamLead ? (leadTeams[0]?.id || currentUser.teamId) : selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            disabled={isSingleTeamLead}
            className={`w-auto h-8 pr-8 ${
              isSingleTeamLead
                ? 'bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-90'
                : ''
            }`}
          >
            {userRole === 'lead' ? (
              hasMultipleTeams ? (
                <>
                  <option value="all">All my teams</option>
                  {leadTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </>
              ) : (
                <option value={leadTeams[0]?.id || currentUser.teamId}>
                  {leadTeams[0]?.name || currentUser.teamName}
                </option>
              )
            ) : (
              <>
                <option value="all">All teams</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </>
            )}
          </CustomSelect>
        </div>
      </div>

      {/* Main Table Structure */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No leave requests found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-gray-500 uppercase tracking-wider font-semibold text-[11px]">
                  <th className="px-5 py-3.5">NAME</th>
                  <th className="px-4 py-3.5">DURATION</th>
                  <th className="px-4 py-3.5">FROM</th>
                  <th className="px-4 py-3.5">TO</th>
                  <th className="px-4 py-3.5">TYPE</th>
                  {activeTab !== 'pending' && (
                    <th className="px-4 py-3.5">STATUS</th>
                  )}
                  {isSuperAdmin && (
                    <th className="px-4 py-3.5">TEAM LEAD</th>
                  )}
                  <th className="px-4 py-3.5">DAYS LEFT</th>
                  <th className="px-5 py-3.5 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRequests.map((req, idx) => {
                  const emp = employees.find((e) => e.id === req.employeeId);
                  const currentDaysLeft = emp ? emp.daysRemaining : req.daysLeft;
                  const isPending = req.status === 'pending';
                  const isOwnRequest = req.employeeId === currentUser.id;
                  const canApproveDeny = userRole === 'superadmin' || (userRole === 'lead' && !isOwnRequest);
                  const openUpwards = filteredRequests.length >= 3 && idx >= filteredRequests.length - 2;

                  return (
                    <tr key={req.id} className="hover:bg-gray-50/70 transition-colors">
                      {/* NAME */}
                      <td className="px-5 py-4 align-middle font-semibold text-[#111827]">
                        {req.employeeName}
                      </td>

                      {/* DURATION */}
                      <td className="px-4 py-4 align-middle text-gray-700 font-medium">
                        {req.workingDays} {req.workingDays === 1 ? 'day' : 'days'}
                      </td>

                      {/* FROM */}
                      <td className="px-4 py-4 align-middle text-gray-700 font-medium">
                        {formatDisplayDate(req.startDate)}
                      </td>

                      {/* TO */}
                      <td className="px-4 py-4 align-middle text-gray-700 font-medium">
                        {formatDisplayDate(req.endDate)}
                      </td>

                      {/* TYPE */}
                      <td className="px-4 py-4 align-middle">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700 whitespace-nowrap">
                          {req.category}
                        </span>
                      </td>

                      {/* STATUS */}
                      {activeTab !== 'pending' && (
                        <td className="px-4 py-4 align-middle">
                          {req.status === 'approved' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60 whitespace-nowrap">
                              Approved
                            </span>
                          ) : req.status === 'pending' ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200/60 whitespace-nowrap">
                              Pending
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200/60 whitespace-nowrap">
                              Declined
                            </span>
                          )}
                        </td>
                      )}

                      {/* TEAM LEAD (Super Admin view only) */}
                      {isSuperAdmin && (
                        <td className="px-4 py-4 align-middle text-gray-700">
                          {req.responsibleTl}
                        </td>
                      )}

                      {/* DAYS LEFT */}
                      <td className="px-4 py-4 align-middle font-semibold text-[#111827]">
                        <span className={currentDaysLeft < 0 ? 'text-red-600' : ''}>
                          {currentDaysLeft} {currentDaysLeft === 1 || currentDaysLeft === -1 ? 'day' : 'days'}
                        </span>
                      </td>

                      {/* ACTIONS */}
                      <td className="px-5 py-4 align-middle text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end relative">
                          {isPending && canApproveDeny && (
                            <button
                              onClick={() => onApprove(req.id)}
                              className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors shadow-2xs whitespace-nowrap cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                              <span>Approve</span>
                            </button>
                          )}

                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuId(openMenuId === req.id ? null : req.id);
                              }}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-[#111827] hover:bg-gray-100 transition-colors cursor-pointer"
                              title="More options"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuId === req.id && (
                              <div
                                className={`absolute right-0 ${
                                  openUpwards ? 'bottom-full mb-1' : 'top-full mt-1'
                                } w-[124px] bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50 text-left text-xs font-normal`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {isPending ? (
                                  canApproveDeny ? (
                                    <>
                                      <button
                                        onClick={() => {
                                          onDeny(req.id);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 text-[#111827] hover:bg-red-50 hover:text-red-600 flex items-center gap-2 transition-colors cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                        <span>Deny</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          onDownloadPdf(req);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                      >
                                        <Download className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                        <span>Download</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          onDelete?.(req.id);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                        <span>Delete</span>
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        onClick={() => {
                                          onCancelRequest?.(req.id);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 text-[#111827] hover:bg-red-50 hover:text-red-600 flex items-center gap-2 transition-colors cursor-pointer"
                                      >
                                        <Ban className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                        <span>Cancel</span>
                                      </button>
                                      <button
                                        onClick={() => {
                                          onDownloadPdf(req);
                                          setOpenMenuId(null);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                      >
                                        <Download className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                        <span>Download</span>
                                      </button>
                                    </>
                                  )
                                ) : (
                                  <button
                                    onClick={() => {
                                      onDownloadPdf(req);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                                    <span>Download</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
