import { Calendar, CalendarRange, Clock, MapPin, Pencil, Trash2 } from 'lucide-react';
import type { Exam } from '../types/exam';
import {
  categoryDotColor,
  formatMonthGroup,
  resultBadgeClass,
  statusBadgeClass
} from '../utils/examHelpers';
import { DocPills } from './DocPills';
import { EmptyState } from './EmptyState';

interface TimelineViewProps {
  exams: Exam[];
  onEditExam: (id: string) => void;
  onDeleteExam: (id: string) => void;
  onResetFilters: () => void;
}

export function TimelineView({ exams, onEditExam, onDeleteExam, onResetFilters }: TimelineViewProps) {
  if (exams.length === 0) return <EmptyState onResetFilters={onResetFilters} />;

  const groups = new Map<string, Exam[]>();
  for (const ex of exams) {
    const key = formatMonthGroup(ex.startDate);
    const list = groups.get(key) ?? [];
    list.push(ex);
    groups.set(key, list);
  }

  return (
    <div className="space-y-5">
      {Array.from(groups.entries()).map(([monthLabel, items]) => (
        <div key={monthLabel} className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-white/80 border-b border-slate-200/85 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-orange-600" />
              <span>{monthLabel}</span>
            </h3>
            <span className="font-mono-code text-xs text-slate-600">
              {items.length} exam{items.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="divide-y divide-slate-200/80">
            {items.map((ex) => (
              <div
                key={ex.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-white/45 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${categoryDotColor(ex.category)}`} />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-sm text-slate-900">{ex.name}</span>
                      <span className="text-xs text-slate-600">&bull; {ex.stage || 'General'}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(
                          ex.status
                        )}`}
                      >
                        {ex.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${resultBadgeClass(
                          ex.result
                        )}`}
                      >
                        {ex.result}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 text-slate-800">
                        <Calendar className="w-3.5 h-3.5 text-orange-600" /> {ex.examDateText || 'TBA'}
                      </span>
                      {ex.centre && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-600" /> {ex.centre}
                        </span>
                      )}
                      {ex.expectedResultDate && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-sky-600" /> Result: {ex.expectedResultDate}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 self-end lg:self-center shrink-0">
                  <DocPills exam={ex} />
                  <button
                    type="button"
                    onClick={() => onEditExam(ex.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white/55 hover:bg-blue-600 hover:text-white rounded-lg border border-slate-300/85 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteExam(ex.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-500/12 rounded-lg cursor-pointer transition-colors"
                    aria-label={`Delete ${ex.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
