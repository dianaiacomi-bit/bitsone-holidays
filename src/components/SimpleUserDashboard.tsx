import React, { useState, useEffect, useMemo } from 'react';
import { LeaveRequest, Employee, UserRole, BalanceAdjustment } from '../types/holiday';
import { formatDisplayDate } from '../utils/dateUtils';
import { MoreVertical, Download, X, Info, Plus } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface SimpleUserDashboardProps {
  currentUser: Employee;
  userRole?: UserRole;
  requests: LeaveRequest[];
  adjustments?: BalanceAdjustment[];
  onDownloadPdf: (req: LeaveRequest) => void;
  onCancelRequest?: (id: string) => void;
  onOpenAddLeave?: () => void;
}

interface CombinedHistoryItem {
  id: string;
  isAdjustment: boolean;
  dateForSort: string;
  durationText: string;
  fromText: string;
  toText: string;
  type: string;
  description: string;
  status: 'applied' | 'approved' | 'pending' | 'declined';
  rawRequest?: LeaveRequest;
  rawAdjustment?: BalanceAdjustment;
}

export const SimpleUserDashboard: React.FC<SimpleUserDashboardProps> = ({
  currentUser,
  userRole = 'employee',
  requests,
  adjustments = [],
  onDownloadPdf,
  onCancelRequest,
  onOpenAddLeave,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = () => setOpenMenuId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // Base standard allocation for selected year
  const baseAllocation =
    currentUser.totalDaysByYear?.[selectedYear] || 25;

  // Filter adjustments for this user in selected year
  const userAdjustmentsForYear = useMemo(() => {
    return adjustments.filter((adj) => {
      if (adj.employeeId !== currentUser.id) return false;
      const yearStr = adj.date ? adj.date.substring(0, 4) : adj.adjustedAt.substring(0, 4);
      return yearStr === String(selectedYear);
    });
  }, [adjustments, currentUser.id, selectedYear]);

  // Total adjusted days granted in this year
  const totalAdjustedDays = useMemo(() => {
    return userAdjustmentsForYear.reduce((sum, adj) => {
      const delta = adj.adjustmentType === 'add' ? adj.days : -adj.days;
      return sum + delta;
    }, 0);
  }, [userAdjustmentsForYear]);

  const [showAdjustmentsTooltip, setShowAdjustmentsTooltip] = useState<boolean>(false);

  // Close tooltip on outside click
  useEffect(() => {
    if (!showAdjustmentsTooltip) return;
    const handleClickOutside = () => setShowAdjustmentsTooltip(false);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showAdjustmentsTooltip]);

  // Filter requests for this employee in the selected year
  const myRequests = useMemo(() => {
    return requests.filter(
      (r) =>
        r.employeeId === currentUser.id &&
        r.startDate.startsWith(String(selectedYear))
    );
  }, [requests, currentUser.id, selectedYear]);

  // Pending: days in requests awaiting approval
  const pendingDays = useMemo(() => {
    return myRequests
      .filter((r) => r.status === 'pending')
      .reduce((sum, r) => sum + (r.workingDays || 0), 0);
  }, [myRequests]);

  // Used: days used so far this year
  const usedDays = useMemo(() => {
    const approvedCount = myRequests
      .filter((r) => r.status === 'approved')
      .reduce((sum, r) => sum + (r.workingDays || 0), 0);
    if (approvedCount > 0) return approvedCount;
    const inferred = baseAllocation + totalAdjustedDays - currentUser.daysRemaining - pendingDays;
    return inferred > 0 ? inferred : 0;
  }, [myRequests, baseAllocation, totalAdjustedDays, currentUser.daysRemaining, pendingDays]);

  // Is approver (Super Admin or Team Lead)
  const isApprover = userRole === 'superadmin' || userRole === 'lead';

  // Combined History items (Requests + Adjustments), sorted chronologically descending
  const historyItems: CombinedHistoryItem[] = useMemo(() => {
    const list: CombinedHistoryItem[] = [];

    for (const req of myRequests) {
      list.push({
        id: req.id,
        isAdjustment: false,
        dateForSort: req.startDate,
        durationText: `${req.workingDays} ${req.workingDays === 1 ? 'day' : 'days'}`,
        fromText: formatDisplayDate(req.startDate),
        toText: formatDisplayDate(req.endDate),
        type: req.category,
        description: req.description || '—',
        status: req.status,
        rawRequest: req,
      });
    }

    for (const adj of userAdjustmentsForYear) {
      const sign = adj.adjustmentType === 'add' ? '+' : '-';
      const dateDisplay = adj.date ? formatDisplayDate(adj.date) : '—';
      list.push({
        id: adj.id,
        isAdjustment: true,
        dateForSort: adj.date || adj.adjustedAt.split('T')[0],
        durationText: `${sign}${adj.days} ${adj.days === 1 ? 'day' : 'days'}`,
        fromText: dateDisplay,
        toText: dateDisplay,
        type: 'Adjustment',
        description: adj.description || 'Adjustment',
        status: 'applied',
        rawAdjustment: adj,
      });
    }

    return list.sort((a, b) => b.dateForSort.localeCompare(a.dateForSort));
  }, [myRequests, userAdjustmentsForYear]);

  // Download adjustment statement
  const handleDownloadAdjustmentDoc = (adj: BalanceAdjustment) => {
    const content = `BitStone Leave Adjustment Record
========================================
Employee: ${adj.employeeName}
Adjustment: ${adj.adjustmentType === 'add' ? `+${adj.days}` : `-${adj.days}`} business days
Date Applied: ${adj.date || adj.adjustedAt.split('T')[0]}
Reason: ${adj.description}
Status: APPLIED
Record ID: ${adj.id}
Generated: ${new Date().toLocaleDateString('en-GB')}
========================================
BitStone Holidays · hub.bitstone.eu`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `BitStone-Adjustment-${adj.employeeName.replace(/\s+/g, '-')}-${adj.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Data consistency: Total Leave days INCLUDING adjustments
  const totalEffectiveDays = baseAllocation + totalAdjustedDays;

  // Awaiting approval (days in requests awaiting approval)
  const awaitingApproval = useMemo(() => {
    return myRequests
      .filter((r) => r.status === 'pending')
      .reduce((sum, r) => sum + (r.workingDays || 0), 0);
  }, [myRequests]);

  // Days used (approved days taken so far this year)
  const daysUsed = useMemo(() => {
    const approvedCount = myRequests
      .filter((r) => r.status === 'approved')
      .reduce((sum, r) => sum + (r.workingDays || 0), 0);
    if (approvedCount > 0) return approvedCount;
    return Math.max(0, totalEffectiveDays - (currentUser.daysRemaining || 0) - awaitingApproval);
  }, [myRequests, totalEffectiveDays, currentUser.daysRemaining, awaitingApproval]);

  // Days Left
  const daysLeft = Math.max(0, totalEffectiveDays - daysUsed - awaitingApproval);

  const totalForBar = Math.max(totalEffectiveDays, 1);
  const usedWidth = Math.max(0, Math.min(100, (daysUsed / totalForBar) * 100));
  const awaitingWidth = Math.max(0, Math.min(100 - usedWidth, (awaitingApproval / totalForBar) * 100));

  return (
    <div className="space-y-6">
      {/* Page Title: "My leaves" on left, "Add leave" button on right */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#111827]">
          My leaves
        </h1>
        {onOpenAddLeave && (
          <button
            onClick={onOpenAddLeave}
            className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#E31B23] hover:bg-[#c8161d] rounded-lg transition-colors shadow-xs whitespace-nowrap cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5 text-white stroke-[2.5]" />
            <span>Add leave</span>
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-y-4 gap-x-6 items-start w-full">
          {/* 1. Days left */}
          <div className="sm:col-span-2 flex flex-col">
            <span className="text-[13px] font-medium text-gray-500 mb-2.5">
              Days left
            </span>
            <span className="text-3xl font-bold text-[#111827] leading-none">
              {daysLeft}
            </span>
          </div>

          {/* 2. Pending */}
          <div className="sm:col-span-2 flex flex-col">
            <span className="text-[13px] font-medium text-gray-500 mb-2.5">
              Pending
            </span>
            <span className="text-3xl font-bold text-[#111827] leading-none">
              {awaitingApproval}
            </span>
          </div>

          {/* 3. Days used */}
          <div className="sm:col-span-2 flex flex-col">
            <span className="text-[13px] font-medium text-gray-500 mb-2.5">
              Days used
            </span>
            <span className="text-3xl font-bold text-[#111827] leading-none">
              {daysUsed}
            </span>
          </div>

          {/* 4. Total leave days */}
          <div className="sm:col-span-3 flex flex-col">
            <span className="text-[13px] font-medium text-gray-500 mb-2.5">
              Total leave days
            </span>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-3xl font-bold text-[#111827]">
                {totalEffectiveDays}
              </span>
              {userAdjustmentsForYear.length > 0 && (
                <div
                  className="relative group inline-flex items-center"
                  onMouseEnter={() => setShowAdjustmentsTooltip(true)}
                  onMouseLeave={() => setShowAdjustmentsTooltip(false)}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowAdjustmentsTooltip((prev) => !prev);
                    }}
                    aria-label="View adjustments breakdown"
                    className="p-0.5 text-gray-400 hover:text-[#111827] focus:outline-none transition-colors cursor-pointer"
                  >
                    <Info className="w-4 h-4" />
                  </button>

                  <div
                    role="tooltip"
                    className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 px-3.5 py-2.5 text-xs leading-snug text-left font-normal text-gray-100 bg-[#111827] border border-gray-800 rounded-lg shadow-xl z-50 pointer-events-none transition-all duration-150 ${
                      showAdjustmentsTooltip
                        ? 'opacity-100 visible'
                        : 'opacity-0 invisible group-hover:opacity-100 group-hover:visible'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-gray-300">Base allocation</span>
                        <span className="font-medium text-white tabular-nums shrink-0">
                          {baseAllocation} {baseAllocation === 1 ? 'day' : 'days'}
                        </span>
                      </div>

                      <div className="pt-1.5 border-t border-gray-800 space-y-1">
                        <div className="text-[11px] font-medium text-gray-400">
                          Adjustments
                        </div>
                        {userAdjustmentsForYear.map((adj) => {
                          const sign = adj.adjustmentType === 'add' ? '+' : '-';
                          return (
                            <div
                              key={adj.id}
                              className="flex items-start justify-between gap-3"
                            >
                              <span className="text-gray-300 break-words">
                                {adj.description || 'Adjustment'}
                              </span>
                              <span
                                className={`font-medium tabular-nums shrink-0 ${
                                  adj.adjustmentType === 'add'
                                    ? 'text-emerald-400'
                                    : 'text-rose-400'
                                }`}
                              >
                                {sign}
                                {adj.days} {adj.days === 1 ? 'day' : 'days'}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-1.5 border-t border-gray-700 flex items-center justify-between gap-3">
                        <span className="font-semibold text-white">Total</span>
                        <span className="font-semibold text-white tabular-nums shrink-0">
                          {totalEffectiveDays}{' '}
                          {totalEffectiveDays === 1 ? 'day' : 'days'}
                        </span>
                      </div>
                    </div>
                    <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-[#111827]" />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 5. Year selector */}
          <div className="sm:col-span-3 flex flex-col sm:items-end">
            <span className="text-[13px] font-medium text-gray-500 mb-2.5">
              Year
            </span>
            <CustomSelect
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-[100px]"
            >
              <option value={2026}>2026</option>
              <option value={2025}>2025</option>
              <option value={2024}>2024</option>
            </CustomSelect>
          </div>
        </div>

        {/* USAGE BAR: Consumed vs remaining */}
        <div className="w-full flex flex-col gap-2 pt-1">
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden flex">
            {usedWidth > 0 && (
              <div
                style={{ width: `${usedWidth}%` }}
                className="bg-[#111827] h-full transition-all duration-300"
                title={`Days used: ${daysUsed} days`}
              />
            )}
            {awaitingWidth > 0 && (
              <div
                style={{ width: `${awaitingWidth}%` }}
                className="bg-amber-400 h-full transition-all duration-300"
                title={`Pending: ${awaitingApproval} days`}
              />
            )}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-5 text-xs text-gray-500 font-medium pt-0.5">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#111827]" />
              <span>Days used</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Pending</span>
            </span>
          </div>
        </div>
      </div>

      {/* History table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-xs">
        <div className="p-4 border-b border-gray-200 font-semibold text-sm text-[#111827]">
          History
        </div>

        {historyItems.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500">
            No leave requests recorded for {selectedYear}.
          </div>
        ) : (
          <div className="overflow-visible">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-gray-500 uppercase tracking-wider font-semibold text-[11px]">
                  <th className="px-5 py-3.5">DURATION</th>
                  <th className="px-4 py-3.5">FROM</th>
                  <th className="px-4 py-3.5">TO</th>
                  <th className="px-4 py-3.5">TYPE</th>
                  <th className="px-4 py-3.5">DESCRIPTION</th>
                  <th className="px-4 py-3.5">STATUS</th>
                  {!isApprover && (
                    <th className="px-4 py-3.5">CURRENT TEAM LEAD</th>
                  )}
                  <th className="px-5 py-3.5 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {historyItems.map((item, idx) => {
                  const openUpwards = idx >= historyItems.length - 2;

                  return (
                    <tr
                      key={item.id}
                      className={
                        item.isAdjustment
                          ? 'bg-gray-50/50 hover:bg-gray-50 transition-colors'
                          : 'hover:bg-gray-50/70 transition-colors'
                      }
                    >
                      {/* DURATION */}
                      <td className="px-5 py-4 font-semibold text-[#111827] whitespace-nowrap">
                        <span
                          className={
                            item.isAdjustment && item.durationText.startsWith('+')
                              ? 'text-emerald-600 font-semibold'
                              : ''
                          }
                        >
                          {item.durationText}
                        </span>
                      </td>

                      {/* FROM */}
                      <td className="px-4 py-4 font-medium text-gray-700 whitespace-nowrap">
                        {item.fromText}
                      </td>

                      {/* TO */}
                      <td className="px-4 py-4 font-medium text-gray-700 whitespace-nowrap">
                        {item.toText}
                      </td>

                      {/* TYPE */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
                            item.isAdjustment
                              ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>

                      {/* DESCRIPTION */}
                      <td className="px-4 py-4 text-gray-500 text-xs max-w-xs break-words">
                        {item.description}
                      </td>

                      {/* STATUS */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {item.status === 'applied' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200/60 whitespace-nowrap">
                            Applied
                          </span>
                        ) : item.status === 'approved' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60 whitespace-nowrap">
                            Approved
                          </span>
                        ) : item.status === 'pending' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200/60 whitespace-nowrap">
                            Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200/60 whitespace-nowrap">
                            Declined
                          </span>
                        )}
                      </td>

                      {/* CURRENT TEAM LEAD */}
                      {!isApprover && (
                        <td className="px-4 py-4 text-gray-700 whitespace-nowrap">
                          {item.rawRequest?.responsibleTl || currentUser.leadName || 'Dan Bilauca'}
                        </td>
                      )}

                      {/* ACTIONS */}
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === item.id ? null : item.id);
                            }}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-[#111827] hover:bg-gray-100 transition-colors cursor-pointer"
                            title="More options"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openMenuId === item.id && (
                            <div
                              className={`absolute right-0 ${
                                openUpwards ? 'bottom-full mb-1' : 'top-full mt-1'
                              } w-36 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50 text-left text-xs font-normal`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {item.isAdjustment && item.rawAdjustment ? (
                                <button
                                  onClick={() => {
                                    handleDownloadAdjustmentDoc(item.rawAdjustment!);
                                    setOpenMenuId(null);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-gray-500" />
                                  <span>Download</span>
                                </button>
                              ) : item.status === 'pending' ? (
                                <>
                                  <button
                                    onClick={() => {
                                      if (item.rawRequest) onCancelRequest?.(item.rawRequest.id);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5 text-gray-500" />
                                    <span>Cancel request</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (item.rawRequest) onDownloadPdf(item.rawRequest);
                                      setOpenMenuId(null);
                                    }}
                                    className="w-full text-left px-3 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    <Download className="w-3.5 h-3.5 text-gray-500" />
                                    <span>Download</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={() => {
                                    if (item.rawRequest) onDownloadPdf(item.rawRequest);
                                    setOpenMenuId(null);
                                  }}
                                  className="w-full text-left px-3 py-1.5 text-[#111827] hover:bg-gray-50 flex items-center gap-2 transition-colors cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5 text-gray-500" />
                                  <span>Download</span>
                                </button>
                              )}
                            </div>
                          )}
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
