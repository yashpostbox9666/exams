import { CalendarPlus, ChevronLeft, ChevronRight, Clock, Copy, Hourglass, MapPin, Pencil, Plus } from 'lucide-react';
import type { Exam } from '../types/exam';
import { formatDateNice, getTodayISO, statusBadgeClass } from '../utils/examHelpers';
import { DocPills } from './DocPills';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface CalendarViewProps {
  exams: Exam[];
  allExams: Exam[];
  year: number;
  month: number;
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  onChangeMonth: (year: number, month: number, selectFirstExamDate?: boolean) => void;
  onJumpToNextExam: () => void;
  onJumpToToday: () => void;
  onEditExam: (id: string) => void;
  onAddExamOnDate: (iso: string) => void;
  onCopyText: (text: string) => void;
}

export function CalendarView({
  exams,
  year,
  month,
  selectedDate,
  onSelectDate,
  onChangeMonth,
  onJumpToNextExam,
  onJumpToToday,
  onEditExam,
  onAddExamOnDate,
  onCopyText
}: CalendarViewProps) {
  const byDate = new Map<string, Exam[]>();
  const activeMonths = new Map<string, { y: number; m: number; count: number }>();
  const unscheduled: Exam[] = [];

  for (const ex of exams) {
    if (ex.startDate && /^\d{4}-\d{2}-\d{2}$/.test(ex.startDate)) {
      const existing = byDate.get(ex.startDate) ?? [];
      existing.push(ex);
      byDate.set(ex.startDate, existing);

      const [y, m] = ex.startDate.split('-').map(Number);
      const mk = `${y}-${String(m - 1).padStart(2, '0')}`;
      const prev = activeMonths.get(mk);
      if (prev) {
        prev.count += 1;
      } else {
        activeMonths.set(mk, { y, m: m - 1, count: 1 });
      }
    } else {
      unscheduled.push(ex);
    }
  }

  const sortedMonths = Array.from(activeMonths.values()).sort((a, b) => a.y - b.y || a.m - b.m);
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = getTodayISO();
  const selectedIso = selectedDate || todayIso;

  const selExams = byDate.get(selectedIso) ?? [];
  const selDateNice = /^\d{4}-\d{2}-\d{2}$/.test(selectedIso) ? formatDateNice(selectedIso) : selectedIso;

  const handlePrevMonth = () => {
    if (month === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, month - 1);
  };

  const handleNextMonth = () => {
    if (month === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, month + 1);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {MONTH_NAMES[month]} {year}
              </h3>
              <p className="text-xs text-slate-600">
                Click any date to view exam venue, PDFs, or add a new exam
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="glass-chip p-2 rounded-xl text-slate-800 cursor-pointer"
                title="Previous month"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onJumpToToday}
                className="glass-chip px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={onJumpToNextExam}
                className="glass-chip px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 cursor-pointer"
              >
                Next Exam
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="glass-chip p-2 rounded-xl text-slate-800 cursor-pointer"
                title="Next month"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {sortedMonths.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {sortedMonths.map((item) => {
                const isCur = item.y === year && item.m === month;
                return (
                  <button
                    key={`${item.y}-${item.m}`}
                    type="button"
                    onClick={() => onChangeMonth(item.y, item.m, true)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                      isCur ? 'royal-btn-primary' : 'glass-chip text-slate-800 hover:border-amber-400/60'
                    }`}
                  >
                    <span>
                      {SHORT_MONTHS[item.m]} {item.y}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none ${
                        isCur ? 'bg-amber-300/25 text-amber-200' : 'bg-blue-600/12 text-blue-700'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center">
            {DAY_NAMES.map((dn) => (
              <div key={dn} className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-600 py-1">
                <span className="sm:hidden">{dn.charAt(0)}</span>
                <span className="hidden sm:inline">{dn}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {Array.from({ length: firstDay }).map((_, idx) => (
              <div
                key={`blank-${idx}`}
                className="min-h-[48px] sm:min-h-[96px] rounded-lg sm:rounded-xl bg-white/15 border border-white/30"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const d = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const dayExams = byDate.get(iso) ?? [];
              const isToday = iso === todayIso;
              const isSelected = iso === selectedIso;

              let cellBorder = 'border-white/65 bg-white/35 hover:bg-white/60';
              if (isSelected) {
                cellBorder = 'border-amber-500/80 bg-white/75 ring-2 ring-amber-400/50 shadow-md';
              } else if (dayExams.length > 0) {
                cellBorder = 'border-blue-400/55 bg-white/55 hover:bg-white/75 shadow-sm';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => onSelectDate(iso)}
                  className={`cal-day-cell text-left min-h-[48px] sm:min-h-[96px] p-1 sm:p-2 rounded-lg sm:rounded-xl border backdrop-blur-md transition-all flex flex-col items-center sm:items-stretch justify-between sm:justify-start gap-1 focus:outline-none cursor-pointer ${cellBorder}`}
                >
                  <div className="flex items-center justify-center sm:justify-between w-full">
                    <span
                      className={`text-[11px] sm:text-xs font-bold ${
                        isToday
                          ? 'w-5 h-5 sm:w-6 sm:h-6 rounded-full royal-btn-primary inline-flex items-center justify-center text-[10px] sm:text-[11px]'
                          : dayExams.length > 0
                          ? 'text-slate-900'
                          : 'text-slate-600'
                      }`}
                    >
                      {d}
                    </span>
                    {dayExams.length > 0 && (
                      <span
                        className={`hidden sm:inline-block w-1.5 h-1.5 rounded-full ${
                          dayExams.some((e) => e.status === 'Upcoming') ? 'bg-orange-500' : 'bg-emerald-500'
                        }`}
                      />
                    )}
                  </div>

                  {/* Mobile compact dots (avoids unreadable 2-letter truncated chips on narrow screens) */}
                  {dayExams.length > 0 && (
                    <div className="flex sm:hidden items-center justify-center gap-0.5 flex-wrap pb-0.5">
                      {dayExams.slice(0, 3).map((ex) => (
                        <span
                          key={ex.id}
                          className={`w-1.5 h-1.5 rounded-full ${
                            ex.status === 'Upcoming'
                              ? 'bg-orange-500'
                              : ex.status === 'Completed'
                              ? 'bg-emerald-500'
                              : 'bg-blue-600'
                          }`}
                        />
                      ))}
                      {dayExams.length > 3 && (
                        <span className="text-[8px] font-bold text-blue-700 leading-none">+</span>
                      )}
                    </div>
                  )}

                  {/* Desktop full chips */}
                  <div className="hidden sm:block space-y-1 w-full overflow-hidden">
                    {dayExams.slice(0, 2).map((ex) => {
                      let chipCls = 'bg-blue-600/15 text-blue-900 border-blue-400/40';
                      if (ex.status === 'Upcoming') chipCls = 'bg-orange-500/18 text-orange-900 border-orange-400/50';
                      else if (ex.status === 'Completed') chipCls = 'bg-emerald-500/18 text-emerald-900 border-emerald-400/45';
                      else if (ex.status === 'Skipped') chipCls = 'bg-slate-400/20 text-slate-700 border-slate-400/40';

                      return (
                        <div
                          key={ex.id}
                          className={`truncate px-1.5 py-0.5 rounded-md text-[10px] font-semibold border leading-tight ${chipCls}`}
                        >
                          {ex.name}
                        </div>
                      );
                    })}
                    {dayExams.length > 2 && (
                      <div className="text-[10px] font-semibold text-blue-700 px-1">
                        +{dayExams.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200/75 text-[11px] text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              Upcoming
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              Applied
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Completed
            </span>
          </div>
        </div>

        <div className="lg:col-span-4 glass-panel rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-800">Selected Date</div>
              <h4 className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5">{selDateNice}</h4>
            </div>
            <button
              type="button"
              onClick={() => onAddExamOnDate(selectedIso)}
              className="glass-chip p-2 rounded-xl text-slate-800 cursor-pointer"
              title="Add exam on this date"
              aria-label="Add exam on this date"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {selExams.length > 0 ? (
              selExams.map((ex) => (
                <div key={ex.id} className="glass-card rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                        {ex.category}
                      </div>
                      <h4 className="font-display text-base font-bold text-slate-900 leading-snug">{ex.name}</h4>
                      {ex.stage && <div className="text-xs text-blue-700 font-medium">{ex.stage}</div>}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadgeClass(
                        ex.status
                      )}`}
                    >
                      {ex.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-700">
                    {ex.shiftTime && (
                      <div className="flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-orange-600 mt-0.5 shrink-0" />
                        <span>{ex.shiftTime}</span>
                      </div>
                    )}
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                      <span>{ex.centre || 'Centre not allotted yet'}</span>
                    </div>
                    {ex.regNumber && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span>
                          Reg: <span className="font-mono-code font-semibold text-slate-900">{ex.regNumber}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyText(ex.regNumber)}
                          className="p-1 text-slate-500 hover:text-orange-700 rounded cursor-pointer"
                          title="Copy registration number"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    {ex.rollNumber && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span>
                          Roll: <span className="font-mono-code font-semibold text-sky-700">{ex.rollNumber}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyText(ex.rollNumber)}
                          className="p-1 text-slate-500 hover:text-sky-700 rounded cursor-pointer"
                          title="Copy roll number"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  {ex.notes && (
                    <p className="text-[11px] text-orange-900 bg-orange-50/85 border border-orange-200 rounded-lg px-2.5 py-1.5 leading-relaxed">
                      {ex.notes}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2 flex-wrap">
                    <DocPills exam={ex} />
                    <button
                      type="button"
                      onClick={() => onEditExam(ex.id)}
                      className="glass-chip px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-900 hover:text-amber-200 inline-flex items-center gap-1 ml-auto cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300/90 bg-white/35 p-5 text-center space-y-2.5">
                <CalendarPlus className="w-7 h-7 text-slate-500 mx-auto" />
                <p className="text-xs font-medium text-slate-700">No exams scheduled on this date.</p>
                <button
                  type="button"
                  onClick={() => onAddExamOnDate(selectedIso)}
                  className="royal-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Exam on This Date</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {unscheduled.length > 0 && (
        <div className="glass-panel rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
              <Hourglass className="w-4 h-4 text-orange-600" />
              <span>Dates TBA / Unscheduled ({unscheduled.length})</span>
            </h4>
            <span className="text-[11px] text-slate-600">Click Edit to assign an exam date</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onEditExam(ex.id)}
                className="glass-chip px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800 inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{ex.name}</span>
                <span className="text-[10px] font-normal text-slate-600">{ex.examDateText || 'TBA'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
