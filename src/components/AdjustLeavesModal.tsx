import React, { useState, useMemo } from 'react';
import { Employee } from '../types/holiday';
import { X } from 'lucide-react';
import { CustomSelect } from './CustomSelect';

interface AdjustLeavesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveAdjustment: (employeeId: string, adjustmentType: 'add' | 'deduct', days: number, reason: string) => void;
  employees: Employee[];
  targetEmployeeId?: string | null;
}

export const AdjustLeavesModal: React.FC<AdjustLeavesModalProps> = ({
  isOpen,
  onClose,
  onSaveAdjustment,
  employees,
  targetEmployeeId,
}) => {
  const [employeeQuery, setEmployeeQuery] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(() => {
    if (targetEmployeeId) {
      const match = employees.find((e) => e.id === targetEmployeeId);
      if (match) return match;
    }
    return null;
  });
  const [isEmployeeDropdownOpen, setIsEmployeeDropdownOpen] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setEmployeeQuery('');
      setIsEmployeeDropdownOpen(false);
      setDays(1);
      setReason('');
      setAdjustmentType('add');
      if (targetEmployeeId) {
        const match = employees.find((e) => e.id === targetEmployeeId);
        setSelectedEmployee(match || null);
      } else {
        setSelectedEmployee(null);
      }
    }
  }, [isOpen, targetEmployeeId, employees]);

  const [adjustmentType, setAdjustmentType] = useState<'add' | 'deduct'>('add');
  const [days, setDays] = useState<number | ''>(1);
  const [reason, setReason] = useState<string>('');

  const currentBalance = selectedEmployee?.daysRemaining ?? null;
  const newBalance = useMemo(() => {
    if (currentBalance === null) return null;
    const val = Number(days) || 0;
    return adjustmentType === 'add' ? currentBalance + val : currentBalance - val;
  }, [currentBalance, adjustmentType, days]);

  const filteredEmployees = useMemo(() => {
    if (!employeeQuery.trim()) return employees;
    return employees.filter((e) =>
      e.name.toLowerCase().includes(employeeQuery.toLowerCase())
    );
  }, [employees, employeeQuery]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee || !reason.trim() || !days || Number(days) <= 0) return;

    onSaveAdjustment(selectedEmployee.id, adjustmentType, Number(days), reason);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white max-w-lg w-full border border-gray-200 rounded-xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827]">
            Adjust leave balance
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-gray-400 hover:text-[#111827] flex items-center justify-center hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative sm:col-span-2">
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Employee
              </label>
              <div className="relative">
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
                  className="w-full h-9 text-xs pl-3 pr-8 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] text-[#111827] placeholder:text-gray-400 transition-colors"
                />
                {(selectedEmployee || employeeQuery) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEmployee(null);
                      setEmployeeQuery('');
                      setIsEmployeeDropdownOpen(false);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center text-gray-400 hover:text-[#111827] hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
                    title="Clear employee"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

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

            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-[#111827] mb-1">
                Number of days
              </label>
              <input
                type="number"
                min={1}
                max={50}
                step={1}
                value={days}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '') {
                    setDays('');
                  } else {
                    const parsed = parseInt(val, 10);
                    if (isNaN(parsed)) {
                      setDays('');
                    } else {
                      setDays(Math.max(1, parsed));
                    }
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' && (days === '' || Number(days) <= 1)) {
                    e.preventDefault();
                    setDays(1);
                  }
                }}
                className="w-full h-9 text-xs px-3 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] text-[#111827] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Adjustment type
            </label>
            <CustomSelect
              value={adjustmentType}
              onChange={(e) => setAdjustmentType(e.target.value as 'add' | 'deduct')}
              className="w-full"
              wrapperClassName="w-full"
            >
              <option value="add">Add Days</option>
              <option value="deduct">Deduct Days</option>
            </CustomSelect>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] mb-1">
              Description <span className="text-[#E31B23]">*</span>
            </label>
            <textarea
              required
              rows={3}
              placeholder="Reason for adjustment..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#111827]/15 focus:border-[#111827] text-[#111827] placeholder:text-gray-400 transition-colors"
            />
          </div>

          {/* Live balance preview */}
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg flex items-center text-xs">
            {currentBalance !== null ? (
              <span className="text-gray-500">
                <span>Current balance: {currentBalance} days →</span>{' '}
                <span className="font-semibold text-[#111827]">
                  New balance:{' '}
                  {newBalance !== null && days !== ''
                    ? `${newBalance} days`
                    : `${currentBalance} days`}
                </span>
                {days !== '' && Number(days) > 0 && (
                  <>
                    {' '}
                    <span
                      className={`font-semibold ${
                        adjustmentType === 'add' ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      ({adjustmentType === 'add' ? `+${days}` : `−${days}`})
                    </span>
                  </>
                )}
              </span>
            ) : (
              <span className="text-gray-500">
                Select an employee to see current and new balance.
              </span>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-semibold text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!selectedEmployee || !reason.trim() || !days || Number(days) <= 0}
              className="h-9 px-4 text-xs font-semibold rounded-lg transition-colors shadow-xs disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed enabled:bg-[#E31B23] enabled:text-white enabled:hover:bg-[#c8161d] cursor-pointer"
            >
              Confirm adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
