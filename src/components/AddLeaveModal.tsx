import React, { useState, useMemo } from 'react';
import { Employee, LeaveCategory, LeaveRequest, PublicHoliday, UserRole } from '../types/holiday';
import { 
  formatYMD, 
  calculateBusinessDays, 
  isWeekend, 
  formatDisplayDate 
} from '../utils/dateUtils';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface AddLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newRequest: Omit<LeaveRequest, 'id' | 'requestedAt'>) => void;
  currentUser: Employee;
  userRole: UserRole;
  employees: Employee[];
  publicHolidays: PublicHoliday[];
  targetEmployeeId?: string | null;
}

export const AddLeaveModal: React.FC<AddLeaveModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  currentUser,
  userRole,
  employees,
  publicHolidays,
  targetEmployeeId,
}) => {
  const isSuperAdmin = userRole === 'superadmin';

  const [employeeQuery, setEmployeeQuery] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(() => {
    if (isSuperAdmin && targetEmployeeId) {
      const match = employees.find((e) => e.id === targetEmployeeId);
      if (match) return match;
    }
    return !isSuperAdmin ? currentUser : null;
  });
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setStartDateStr('');
      setEndDateStr('');
      setDescription('');
      setEmployeeQuery('');
      setIsEmployeeDropdownOpen(false);
      setCategory('Vacation Day');
      if (isSuperAdmin && targetEmployeeId) {
        const match = employees.find((e) => e.id === targetEmployeeId);
        setSelectedEmployee(match || null);
      } else if (!isSuperAdmin) {
        setSelectedEmployee(currentUser);
      } else {
        setSelectedEmployee(null);
      }
    }
  }, [isOpen, targetEmployeeId, isSuperAdmin, employees, currentUser]);

  const [category, setCategory] = useState<LeaveCategory>('Vacation Day');
  const [startDateStr, setStartDateStr] = useState<string>('');
  const [endDateStr, setEndDateStr] = useState<string>('');
  const [description, setDescription] = useState('');
  const [baseMonthDate, setBaseMonthDate] = useState<Date>(new Date(2026, 9, 1));

  const effectiveEmployee = useMemo(() => {
    return isSuperAdmin ? selectedEmployee : currentUser;
  }, [isSuperAdmin, selectedEmployee, currentUser]);

  const effectiveEndDate = endDateStr || startDateStr;

  const businessDays = useMemo(() => {
    if (!startDateStr) return 0;
    return calculateBusinessDays(startDateStr, effectiveEndDate, publicHolidays);
  }, [startDateStr, effectiveEndDate, publicHolidays]);

  const daysRemainingLive = useMemo(() => {
    if (!effectiveEmployee) return 0;
    return effectiveEmployee.daysRemaining - businessDays;
  }, [effectiveEmployee, businessDays]);

  const hasSelection = Boolean(startDateStr);
  const hasRange = Boolean(startDateStr && endDateStr && startDateStr !== endDateStr);

  const handleClearSelection = () => {
    setStartDateStr('');
    setEndDateStr('');
  };

  const filteredEmployees = useMemo(() => {
    if (!employeeQuery.trim()) return employees;
    return employees.filter((e) =>
      e.name.toLowerCase().includes(employeeQuery.toLowerCase())
    );
  }, [employees, employeeQuery]);

  if (!isOpen) return null;

  const leftYear = baseMonthDate.getFullYear();
  const leftMonth = baseMonthDate.getMonth();
  const leftMonthName = baseMonthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const rightMonthDate = new Date(leftYear, leftMonth + 1, 1);
  const rightYear = rightMonthDate.getFullYear();
  const rightMonth = rightMonthDate.getMonth();
  const rightMonthName = rightMonthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const handlePrevMonths = () => {
    setBaseMonthDate(new Date(leftYear, leftMonth - 1, 1));
  };

  const handleNextMonths = () => {
    setBaseMonthDate(new Date(leftYear, leftMonth + 1, 1));
  };

  const handleDayClick = (y: number, m: number, dayNum: number) => {
    const clickedDate = new Date(y, m, dayNum);
    const clickedStr = formatYMD(clickedDate);

    if (!startDateStr || (startDateStr && endDateStr)) {
      setStartDateStr(clickedStr);
      setEndDateStr('');
    } else if (startDateStr && !endDateStr) {
      if (clickedStr < startDateStr) {
        setStartDateStr(clickedStr);
        setEndDateStr('');
      } else {
        setEndDateStr(clickedStr);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveEmployee) return;
    const finalEnd = endDateStr || startDateStr;
    if (!startDateStr || !finalEnd || businessDays === 0) return;

    onSubmit({
      employeeId: effectiveEmployee.id,
      employeeName: effectiveEmployee.name,
      teamId: effectiveEmployee.teamId,
      teamName: effectiveEmployee.teamName,
      category: isSuperAdmin ? category : 'Vacation Day',
      startDate: startDateStr,
      endDate: finalEnd,
      workingDays: businessDays,
      status: 'pending',
      daysLeft: daysRemainingLive,
      responsibleTl: effectiveEmployee.leadName || 'Dan Bilauca',
      description: description || undefined,
    });

    onClose();
  };

  const renderMonthGrid = (y: number, m: number) => {
    const firstDay = new Date(y, m, 1).getDay();
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;
    const totalDays = new Date(y, m + 1, 0).getDate();

    return (
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: startOffset }).map((_, i) => (
          <div key={`offset-${i}`} className="h-8" />
        ))}

        {Array.from({ length: totalDays }).map((_, i) => {
          const dayNum = i + 1;
          const dateObj = new Date(y, m, dayNum);
          const dateStr = formatYMD(dateObj);
          const dayOfWeek = (startOffset + i) % 7;
          const isWk = isWeekend(dateObj);
          const isHoliday = publicHolidays.some((h) => h.date === dateStr);

          const isStart = startDateStr === dateStr;
          const isEnd = endDateStr === dateStr;
          const hasRange = Boolean(startDateStr && endDateStr && startDateStr < endDateStr);
          const isInRange = Boolean(hasRange && dateStr > startDateStr && dateStr < endDateStr);
          const isStartWithRange = isStart && hasRange;
          const isEndWithRange = isEnd && hasRange;

          return (
            <div key={dayNum} className="relative h-8 flex items-center justify-center p-0">
              {isStartWithRange && (
                <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-gray-100 pointer-events-none" />
              )}
              {isEndWithRange && (
                <div className="absolute left-0 top-0 bottom-0 w-1/2 bg-gray-100 pointer-events-none" />
              )}
              {isInRange && (
                <div
                  className={`absolute inset-0 bg-gray-100 pointer-events-none ${
                    dayOfWeek === 0 ? 'rounded-l-full' : ''
                  } ${dayOfWeek === 6 || dayNum === totalDays ? 'rounded-r-full' : ''}`}
                />
              )}

              <button
                type="button"
                disabled={isWk || isHoliday}
                onClick={() => handleDayClick(y, m, dayNum)}
                className={`relative z-10 w-8 h-8 text-xs transition-colors flex items-center justify-center font-medium rounded-full ${
                  isWk
                    ? 'text-gray-300 cursor-not-allowed'
                    : isHoliday
                    ? 'text-emerald-600 font-bold border border-emerald-300 bg-emerald-50 cursor-not-allowed'
                    : isStart || isEnd
                    ? 'bg-[#111827] text-white font-bold shadow-xs cursor-pointer'
                    : isInRange
                    ? 'text-[#111827] font-semibold hover:bg-gray-200 cursor-pointer'
                    : 'text-[#111827] hover:bg-gray-100 cursor-pointer'
                }`}
              >
                {dayNum}
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white max-w-2xl w-full border border-gray-200 rounded-xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827]">
            {isSuperAdmin ? 'Add leave for employee' : 'Request leave'}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-gray-400 hover:text-[#111827] flex items-center justify-center hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {isSuperAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Employee
                </label>
                <input
                  type="text"
                  placeholder="Type to search employee..."
                  value={isEmployeeDropdownOpen ? employeeQuery : (selectedEmployee ? selectedEmployee.name : '')}
                  onChange={(e) => {
                    setEmployeeQuery(e.target.value);
                    setIsEmployeeDropdownOpen(true);
                  }}
                  onFocus={() => {
                    setIsEmployeeDropdownOpen(true);
                    setEmployeeQuery('');
                  }}
                  className="w-full h-9 text-xs px-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] text-[#111827] placeholder:text-gray-400 transition-colors"
                />

                {isEmployeeDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-20">
                    {filteredEmployees.map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setSelectedEmployee(emp);
                          setIsEmployeeDropdownOpen(false);
                          setEmployeeQuery('');
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-[#111827] hover:bg-gray-50 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <span className="font-semibold">{emp.name}</span>
                        <span className="text-[11px] text-gray-500">
                          Days left: {emp.daysRemaining}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111827] mb-1">
                  Leave type
                </label>
                <CustomSelect
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LeaveCategory)}
                  className="w-full"
                  wrapperClassName="w-full"
                >
                  <option value="Vacation Day">Vacation Day (De odihna)</option>
                  <option value="Medical">Medical</option>
                  <option value="Unpaid Leave">Unpaid Leave</option>
                  <option value="Special Leave">Special Leave (Marriage / Bereavement)</option>
                  <option value="Blood Donation">Blood Donation</option>
                  <option value="Recuperare">Recuperare</option>
                  <option value="Concediu fara plata">Concediu fara plata</option>
                </CustomSelect>
              </div>
            </div>
          )}

          {/* Date Range */}
          <div>
            <div className="flex items-center justify-between mb-1.5 min-h-[24px]">
              <label className="text-xs font-semibold text-[#111827]">
                Date range
              </label>

              {startDateStr && (
                <span className="inline-flex items-center px-2.5 py-0.5 text-[11px] font-semibold bg-gray-100 border border-gray-200 rounded-full text-[#111827] select-none">
                  {hasRange
                    ? `${formatDisplayDate(startDateStr)} – ${formatDisplayDate(endDateStr)}`
                    : formatDisplayDate(startDateStr)}
                </span>
              )}
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-2xs">
              <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-100">
                <button
                  type="button"
                  onClick={handlePrevMonths}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-[#111827] hover:bg-gray-100 transition-colors cursor-pointer"
                  title="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center justify-around flex-1 text-xs font-bold text-[#111827]">
                  <span>{leftMonthName}</span>
                  <span>{rightMonthName}</span>
                </div>
                <button
                  type="button"
                  onClick={handleNextMonths}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-500 hover:text-[#111827] hover:bg-gray-100 transition-colors cursor-pointer"
                  title="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-gray-500 mb-1">
                    <span>Mo</span>
                    <span>Tu</span>
                    <span>We</span>
                    <span>Th</span>
                    <span>Fr</span>
                    <span className="text-gray-400">Sa</span>
                    <span className="text-gray-400">Su</span>
                  </div>
                  {renderMonthGrid(leftYear, leftMonth)}
                </div>

                <div>
                  <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-gray-500 mb-1">
                    <span>Mo</span>
                    <span>Tu</span>
                    <span>We</span>
                    <span>Th</span>
                    <span>Fr</span>
                    <span className="text-gray-400">Sa</span>
                    <span className="text-gray-400">Su</span>
                  </div>
                  {renderMonthGrid(rightYear, rightMonth)}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs text-[#111827]">
                <div>
                  Leave days: <span className="font-semibold">{businessDays} selected</span>{' '}
                  {effectiveEmployee ? `(${daysRemainingLive} days left)` : ''}
                </div>
                {hasSelection && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="text-xs font-semibold text-gray-500 hover:text-[#111827] hover:underline transition-colors cursor-pointer"
                  >
                    Clear selection
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Description <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="Add a description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] text-[#111827] placeholder:text-gray-400 transition-colors"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {isSuperAdmin ? (
              <button
                type="submit"
                disabled={businessDays === 0 || !effectiveEmployee}
                className="h-9 px-4 text-xs font-semibold text-white bg-[#E31B23] hover:bg-[#c8161d] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
              >
                Add leave
              </button>
            ) : (
              <button
                type="submit"
                disabled={businessDays === 0 || !effectiveEmployee}
                className="h-9 px-4 text-xs font-semibold text-white bg-[#E31B23] hover:bg-[#c8161d] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-xs cursor-pointer"
              >
                Submit request
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
