import React, { useState, useMemo } from 'react';
import { LeaveRequest, PublicHoliday, UserRole, Employee } from '../types/holiday';
import { TEAMS_DATA } from '../data/mockData';
import { getMonthWeeks } from '../utils/dateUtils';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: LeaveRequest[];
  publicHolidays: PublicHoliday[];
  userRole: UserRole;
  currentUser: Employee;
}

const HUB_SAMPLE_LEAVES: LeaveRequest[] = [
  {
    id: 'cal-1',
    employeeId: 'emp-dan-b',
    employeeName: 'Dan Bilauca',
    teamId: 'team-dotnet',
    teamName: '.NET',
    category: 'Vacation Day',
    startDate: '2026-08-04',
    endDate: '2026-08-06',
    workingDays: 3,
    status: 'approved',
    responsibleTl: 'Dan Bilauca',
    daysLeft: 5,
    requestedAt: '2026-07-20T09:00:00Z',
  },
  {
    id: 'cal-2',
    employeeId: 'emp-diana-i',
    employeeName: 'Diana Iacomi',
    teamId: 'team-design',
    teamName: 'Design',
    category: 'Vacation Day',
    startDate: '2026-08-05',
    endDate: '2026-08-07',
    workingDays: 3,
    status: 'approved',
    responsibleTl: 'Carmen Zdroba',
    daysLeft: 1,
    requestedAt: '2026-07-22T10:00:00Z',
  },
  {
    id: 'cal-3',
    employeeId: 'emp-bogdan-d',
    employeeName: 'Bogdan Dreghici',
    teamId: 'team-dotnet',
    teamName: '.NET',
    category: 'Vacation Day',
    startDate: '2026-08-10',
    endDate: '2026-08-12',
    workingDays: 3,
    status: 'approved',
    responsibleTl: 'Dan Bilauca',
    daysLeft: 10,
    requestedAt: '2026-08-01T09:00:00Z',
  },
  {
    id: 'cal-4',
    employeeId: 'emp-claudia',
    employeeName: 'Claudia Pop',
    teamId: 'team-accounting',
    teamName: 'Accounting',
    category: 'Vacation Day',
    startDate: '2026-08-12',
    endDate: '2026-08-14',
    workingDays: 3,
    status: 'approved',
    responsibleTl: 'Monica Ratiu',
    daysLeft: 8,
    requestedAt: '2026-08-02T11:00:00Z',
  },
  {
    id: 'cal-5',
    employeeId: 'emp-claudiu-r',
    employeeName: 'Claudiu Radu Leustean',
    teamId: 'team-devops',
    teamName: 'Devops',
    category: 'Vacation Day',
    startDate: '2026-08-18',
    endDate: '2026-08-20',
    workingDays: 3,
    status: 'approved',
    responsibleTl: 'Larisa Groza',
    daysLeft: 6,
    requestedAt: '2026-08-05T14:00:00Z',
  },
  {
    id: 'cal-6',
    employeeId: 'emp-miruna',
    employeeName: 'Miruna Neagu',
    teamId: 'team-credibill',
    teamName: 'CrediBill',
    category: 'Vacation Day',
    startDate: '2026-08-25',
    endDate: '2026-08-27',
    workingDays: 3,
    status: 'approved',
    responsibleTl: 'Cristian Popescu',
    daysLeft: 7,
    requestedAt: '2026-08-10T12:00:00Z',
  },
  {
    id: 'cal-7',
    employeeId: 'emp-andrei-s',
    employeeName: 'Andrei Salagean',
    teamId: 'team-dotnet',
    teamName: '.NET',
    category: 'Birthday',
    startDate: '2026-08-21',
    endDate: '2026-08-21',
    workingDays: 1,
    status: 'approved',
    responsibleTl: 'Dan Bilauca',
    daysLeft: 8,
    requestedAt: '2026-08-01T08:00:00Z',
  },
];

export const CalendarModal: React.FC<CalendarModalProps> = ({
  isOpen,
  onClose,
  requests,
  publicHolidays,
}) => {
  const [viewDate, setViewDate] = useState<Date>(new Date(2026, 7, 1));
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthName = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const allAvailableLeaves = useMemo(() => {
    const map = new Map<string, LeaveRequest>();
    HUB_SAMPLE_LEAVES.forEach((l) => map.set(l.id, l));
    requests.forEach((r) => map.set(r.id, r));
    return Array.from(map.values()).filter(
      (r) => r.status === 'approved' || r.status === 'pending'
    );
  }, [requests]);

  const visibleRequests = useMemo(() => {
    if (selectedTeamId === 'all') {
      return allAvailableLeaves;
    }
    return allAvailableLeaves.filter((r) => r.teamId === selectedTeamId);
  }, [allAvailableLeaves, selectedTeamId]);

  const weeks = useMemo(() => {
    return getMonthWeeks(year, month, publicHolidays);
  }, [year, month, publicHolidays]);

  if (!isOpen) return null;

  const handlePrevMonth = () => {
    setViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    setViewDate(new Date(2026, 7, 1));
  };

  const getBarColor = (category: string): { bg: string; text: string } => {
    switch (category) {
      case 'Vacation Day':
        return { bg: '#2563EB', text: '#FFFFFF' };
      case 'Medical':
        return { bg: '#D97706', text: '#FFFFFF' };
      case 'Blood Donation':
      case 'Blood donation':
        return { bg: '#E31B23', text: '#FFFFFF' };
      case 'Unpaid Leave':
      case 'Unpaid leave':
      case 'Concediu fara plata':
        return { bg: '#6B7280', text: '#FFFFFF' };
      case 'National Day':
        return { bg: '#16A34A', text: '#FFFFFF' };
      case 'Birthday':
        return { bg: '#7C3AED', text: '#FFFFFF' };
      default:
        return { bg: '#2563EB', text: '#FFFFFF' };
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 md:p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-5xl w-full border border-gray-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevMonth}
                className="w-8 h-8 rounded-lg text-gray-500 hover:text-[#111827] hover:bg-gray-100 transition-colors flex items-center justify-center cursor-pointer"
                title="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="w-8 h-8 rounded-lg text-gray-500 hover:text-[#111827] hover:bg-gray-100 transition-colors flex items-center justify-center cursor-pointer"
                title="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <h2 className="text-sm font-bold text-[#111827]">
              {monthName}
            </h2>

            <CustomSelect
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="h-8"
            >
              <option value="all">All teams</option>
              {TEAMS_DATA.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </CustomSelect>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleToday}
              className="h-8 px-3 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 rounded-lg transition-colors shadow-2xs cursor-pointer"
            >
              This month
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg text-gray-400 hover:text-[#111827] hover:bg-gray-100 flex items-center justify-center transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto flex-1 bg-white">
          <div className="grid grid-cols-7 border-b border-gray-200 pb-2 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
            <div>MON</div>
            <div>TUE</div>
            <div>WED</div>
            <div>THU</div>
            <div>FRI</div>
            <div>SAT</div>
            <div>SUN</div>
          </div>

          <div className="divide-y divide-gray-200 border-b border-gray-200">
            {weeks.map((week) => {
              const weekStartStr = week.days[0].dateStr;
              const weekEndStr = week.days[6].dateStr;

              const weekRequests = visibleRequests.filter((r) => {
                return r.startDate <= weekEndStr && r.endDate >= weekStartStr;
              });

              const weekHolidays = publicHolidays.filter((h) => {
                return h.date >= weekStartStr && h.date <= weekEndStr;
              });

              interface CalendarItem {
                id: string;
                title: string;
                startStr: string;
                endStr: string;
                color: { bg: string; text: string };
              }

              const itemsToRender: CalendarItem[] = [];

              weekHolidays.forEach((hol) => {
                itemsToRender.push({
                  id: `hol-${hol.date}`,
                  title: hol.name.length > 20 ? `${hol.name.slice(0, 18)}...` : hol.name,
                  startStr: hol.date,
                  endStr: hol.date,
                  color: { bg: '#16A34A', text: '#FFFFFF' },
                });
              });

              weekRequests.forEach((req) => {
                itemsToRender.push({
                  id: req.id,
                  title: req.category === 'Birthday' ? `${req.employeeName} (Birthday)` : req.employeeName,
                  startStr: req.startDate,
                  endStr: req.endDate,
                  color: getBarColor(req.category),
                });
              });

              itemsToRender.sort((a, b) => {
                if (a.startStr !== b.startStr) {
                  return a.startStr.localeCompare(b.startStr);
                }
                return b.endStr.localeCompare(a.endStr);
              });

              const MAX_VISIBLE_LANES = 3;
              const laneOccupancy: boolean[][] = [
                Array(7).fill(false),
                Array(7).fill(false),
                Array(7).fill(false),
              ];

              interface PlacedItem {
                item: CalendarItem;
                laneIndex: number;
                startCol: number;
                endCol: number;
              }

              const placedItems: PlacedItem[] = [];
              const dayOverflowCounts = Array(7).fill(0);
              const dayOverflowNames: string[][] = Array.from({ length: 7 }, () => []);

              itemsToRender.forEach((it) => {
                let startCol = 0;
                if (it.startStr >= weekStartStr) {
                  const idx = week.days.findIndex((d) => d.dateStr === it.startStr);
                  startCol = idx >= 0 ? idx : 0;
                }

                let endCol = 6;
                if (it.endStr <= weekEndStr) {
                  const idx = week.days.findIndex((d) => d.dateStr === it.endStr);
                  endCol = idx >= 0 ? idx : 6;
                }

                let foundLane = -1;
                for (let l = 0; l < MAX_VISIBLE_LANES; l++) {
                  let isFree = true;
                  for (let c = startCol; c <= endCol; c++) {
                    if (laneOccupancy[l][c]) {
                      isFree = false;
                      break;
                    }
                  }
                  if (isFree) {
                    foundLane = l;
                    break;
                  }
                }

                if (foundLane !== -1) {
                  for (let c = startCol; c <= endCol; c++) {
                    laneOccupancy[foundLane][c] = true;
                  }
                  placedItems.push({
                    item: it,
                    laneIndex: foundLane,
                    startCol,
                    endCol,
                  });
                } else {
                  for (let c = startCol; c <= endCol; c++) {
                    dayOverflowCounts[c] += 1;
                    dayOverflowNames[c].push(it.title);
                  }
                }
              });

              return (
                <div key={week.weekIndex} className="relative min-h-[110px] py-1 border-r border-gray-200">
                  <div className="grid grid-cols-7 absolute inset-0 pointer-events-none divide-x divide-gray-200">
                    {week.days.map((day, idx) => (
                      <div
                        key={idx}
                        className={`h-full p-1.5 flex flex-col justify-between ${
                          !day.isCurrentMonth
                            ? 'bg-gray-50/70 text-gray-400'
                            : 'text-[#111827]'
                        }`}
                      >
                        <div className="text-center">
                          <span
                            className={`text-xs font-semibold ${
                              !day.isCurrentMonth
                                ? 'text-gray-400'
                                : 'text-[#111827]'
                            }`}
                          >
                            {day.dayNumber < 10 ? `0${day.dayNumber}` : day.dayNumber}
                          </span>
                        </div>

                        <div className="text-center h-4 flex items-center justify-center">
                          {dayOverflowCounts[idx] > 0 && (
                            <span 
                              title={`Additional off: ${dayOverflowNames[idx].join(', ')}`}
                              className="text-[10px] font-semibold text-[#E31B23] select-none cursor-default"
                            >
                              +{dayOverflowCounts[idx]} more
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="relative pt-6 pb-5 pointer-events-none" style={{ minHeight: '80px' }}>
                    {placedItems.map((placed) => {
                      const leftPercent = (placed.startCol / 7) * 100;
                      const spanDays = placed.endCol - placed.startCol + 1;
                      const widthPercent = (spanDays / 7) * 100;
                      const topPx = 24 + placed.laneIndex * 20;

                      return (
                        <div
                          key={placed.item.id + week.weekIndex}
                          className="absolute h-[18px] flex items-center px-1.5 shadow-2xs select-none pointer-events-none rounded-md"
                          style={{
                            top: `${topPx}px`,
                            left: `calc(${leftPercent}% + 2px)`,
                            width: `calc(${widthPercent}% - 4px)`,
                            backgroundColor: placed.item.color.bg,
                          }}
                        >
                          <span
                            className="truncate text-[10px] font-semibold leading-[18px] block w-full"
                            style={{ color: placed.item.color.text }}
                          >
                            {placed.item.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50/50 flex flex-wrap items-center justify-start gap-5 text-xs shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
            <span className="text-[#111827]">Vacation Day</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
            <span className="text-[#111827]">National Day</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
            <span className="text-[#111827]">Medical</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E31B23]" />
            <span className="text-[#111827]">Blood donation</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#6B7280]" />
            <span className="text-[#111827]">Unpaid leave</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" />
            <span className="text-[#111827]">Birthday</span>
          </div>
        </div>
      </div>
    </div>
  );
};
