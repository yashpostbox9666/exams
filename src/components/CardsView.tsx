import { Calendar, Copy, MapPin, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { Exam, ExamStatus, ResultStatus } from '../types/exam';
import {
  categoryDotColor,
  getDaysUntil,
  resultBadgeClass,
  statusBadgeClass
} from '../utils/examHelpers';
import { DocPills } from './DocPills';
import { EmptyState } from './EmptyState';

interface CardsViewProps {
  exams: Exam[];
  onInlineUpdate: (id: string, field: 'status' | 'result', value: ExamStatus | ResultStatus) => void;
  onEditExam: (id: string) => void;
  onDeleteExam: (id: string) => void;
  onCopyText: (text: string) => void;
  onResetFilters: () => void;
}

const STATUS_OPTIONS: ExamStatus[] = ['Upcoming', 'Applied', 'Completed', 'Skipped'];
const RESULT_OPTIONS: ResultStatus[] = ['Pending', 'Awaited', 'Qualified', 'Selected', 'Not Qualified'];

export function CardsView({
  exams,
  onInlineUpdate,
  onEditExam,
  onDeleteExam,
  onCopyText,
  onResetFilters
}: CardsViewProps) {
  if (exams.length === 0) return <EmptyState onResetFilters={onResetFilters} />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {exams.map((ex) => {
        const days = getDaysUntil(ex.startDate);
        let countdownLabel: string | null = null;
        if ((ex.status === 'Upcoming' || ex.status === 'Applied') && days !== null && days >= 0) {
          countdownLabel = days === 0 ? 'TODAY' : days === 1 ? 'TOMORROW' : `T-${days}D`;
        }

        return (
          <article key={ex.id} className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-medium text-slate-600 mb-1.5">
                    <span className={`w-2 h-2 rounded-full ${categoryDotColor(ex.category)}`} />
                    <span className="truncate uppercase tracking-wider text-[10px]">{ex.category}</span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {ex.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">{ex.stage || 'General Stage'}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadgeClass(ex.status)}`}>
                    {ex.status}
                  </span>
                  {countdownLabel && (
                    <span className="font-mono-code px-2 py-0.5 rounded-md text-[10px] font-semibold bg-orange-500/12 text-orange-700 border border-orange-400/40">
                      {countdownLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-700 bg-white/70 rounded-xl p-3 border border-slate-200/85">
                <div className="flex items-start gap-2">
                  <Calendar className="w-3.5 h-3.5 text-orange-600 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">{ex.examDateText || 'Date TBA'}</span>
                    {ex.shiftTime && <span className="block text-[11px] text-slate-600 mt-0.5">{ex.shiftTime}</span>}
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                  <span className={ex.centre ? 'text-slate-800 leading-relaxed' : 'text-slate-500 italic'}>
                    {ex.centre || 'Centre not allotted yet'}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <select
                    aria-label={`Quick update status for ${ex.name}`}
                    value={ex.status}
                    onChange={(e) => onInlineUpdate(ex.id, 'status', e.target.value as ExamStatus)}
                    className={`text-[11px] font-semibold rounded-md border px-2 py-0.5 bg-white/55 backdrop-blur-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${statusBadgeClass(
                      ex.status
                    )}`}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Quick update result for ${ex.name}`}
                    value={ex.result}
                    onChange={(e) => onInlineUpdate(ex.id, 'result', e.target.value as ResultStatus)}
                    className={`text-[11px] font-semibold rounded-md border px-2 py-0.5 bg-white/55 backdrop-blur-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${resultBadgeClass(
                      ex.result
                    )}`}
                  >
                    {RESULT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {ex.expectedResultDate && (
                    <span className="text-[11px] text-slate-600">Exp: {ex.expectedResultDate}</span>
                  )}
                </div>

                {(ex.regNumber || ex.rollNumber) && (
                  <div className="pt-2 mt-1 border-t border-slate-200/85 space-y-1">
                    {ex.regNumber && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 shrink-0">
                          Reg: <span className="font-mono-code text-slate-800">{ex.regNumber}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyText(ex.regNumber)}
                          className="p-1 text-slate-500 hover:text-orange-700 hover:bg-white/45 rounded transition-colors shrink-0 cursor-pointer"
                          title="Copy registration number"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    {ex.rollNumber && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 shrink-0">
                          Roll: <span className="font-mono-code text-sky-700">{ex.rollNumber}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyText(ex.rollNumber)}
                          className="p-1 text-slate-500 hover:text-sky-700 hover:bg-white/45 rounded transition-colors shrink-0 cursor-pointer"
                          title="Copy roll number"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {ex.notes && (
                <p className="text-[11px] text-orange-900 bg-orange-50/90 border border-orange-200 rounded-lg px-2.5 py-2 leading-relaxed">
                  {ex.notes}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200/85 flex items-center justify-between gap-2 flex-wrap">
              <DocPills exam={ex} />
              <div className="flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  onClick={() => onEditExam(ex.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 glass-chip hover:bg-slate-900 hover:text-amber-200 rounded-lg transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteExam(ex.id)}
                  className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50/90 rounded-lg transition-colors cursor-pointer"
                  aria-label={`Delete ${ex.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
