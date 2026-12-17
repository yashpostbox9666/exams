import { Copy, FileText, Paperclip, Pencil, Ticket, Trash2 } from 'lucide-react';
import type { Exam, ExamStatus, ResultStatus } from '../types/exam';
import { isSafeUrl, resultBadgeClass, statusBadgeClass } from '../utils/examHelpers';
import { openLocalAttachmentInNewTab } from '../utils/localFileStore';
import { EmptyState } from './EmptyState';

interface TableViewProps {
  exams: Exam[];
  onInlineUpdate: (id: string, field: 'status' | 'result', value: ExamStatus | ResultStatus) => void;
  onEditExam: (id: string) => void;
  onDeleteExam: (id: string) => void;
  onCopyText: (text: string) => void;
  onResetFilters: () => void;
}

const STATUS_OPTIONS: ExamStatus[] = ['Upcoming', 'Applied', 'Completed', 'Skipped'];
const RESULT_OPTIONS: ResultStatus[] = ['Pending', 'Awaited', 'Qualified', 'Selected', 'Not Qualified'];

export function TableView({
  exams,
  onInlineUpdate,
  onEditExam,
  onDeleteExam,
  onCopyText,
  onResetFilters
}: TableViewProps) {
  if (exams.length === 0) return <EmptyState onResetFilters={onResetFilters} />;

  return (
    <div className="glass-panel rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/85 border-b border-slate-200/85 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
              <th className="px-3.5 py-3.5">Exam &amp; IDs</th>
              <th className="px-3 py-3.5">Exam Date</th>
              <th className="px-3 py-3.5">Centre</th>
              <th className="px-3 py-3.5">Drive PDFs</th>
              <th className="px-3 py-3.5">Status</th>
              <th className="px-3 py-3.5">Result</th>
              <th className="px-3 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {exams.map((ex) => (
              <tr
                key={ex.id}
                className="hover:bg-white/45 transition-colors border-b border-slate-200/85 last:border-b-0"
              >
                <td className="px-3.5 py-3.5 align-top">
                  <div className="font-display font-bold text-slate-900 text-sm">{ex.name}</div>
                  <div className="text-xs text-slate-600">{ex.stage || '—'}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {ex.regNumber && (
                      <button
                        type="button"
                        onClick={() => onCopyText(ex.regNumber)}
                        className="inline-flex items-center gap-1 text-[10px] font-mono-code text-slate-700 bg-white/50 hover:bg-white/80 border border-slate-300/85 px-1.5 py-0.5 rounded cursor-pointer"
                        title="Click to copy Reg No"
                      >
                        Reg: {ex.regNumber}
                        <Copy className="w-2.5 h-2.5 text-slate-500" />
                      </button>
                    )}
                    {ex.rollNumber && (
                      <button
                        type="button"
                        onClick={() => onCopyText(ex.rollNumber)}
                        className="inline-flex items-center gap-1 text-[10px] font-mono-code text-sky-700 bg-white/50 hover:bg-white/80 border border-slate-300/85 px-1.5 py-0.5 rounded cursor-pointer"
                        title="Click to copy Roll No"
                      >
                        Roll: {ex.rollNumber}
                        <Copy className="w-2.5 h-2.5 text-slate-500" />
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3.5 align-top text-xs whitespace-nowrap">
                  <div className="font-semibold text-slate-900">{ex.examDateText || 'TBA'}</div>
                  {ex.shiftTime && <div className="text-slate-600 mt-0.5 text-[11px]">{ex.shiftTime}</div>}
                </td>
                <td className="px-3 py-3.5 align-top text-xs max-w-[200px]">
                  <span className={ex.centre ? 'text-slate-700' : 'text-slate-500 italic'}>
                    {ex.centre || 'Not set'}
                  </span>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <div className="flex flex-col gap-1.5">
                    {isSafeUrl(ex.applicationUrl) ? (
                      <a
                        href={ex.applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-800"
                      >
                        <FileText className="w-3 h-3" /> App PDF
                      </a>
                    ) : ex.localAppFileId ? (
                      <button
                        type="button"
                        onClick={() =>
                          ex.localAppFileId && void openLocalAttachmentInNewTab(ex.localAppFileId)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        <Paperclip className="w-3 h-3" /> Local App
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500">— App</span>
                    )}
                    {isSafeUrl(ex.callLetterUrl) ? (
                      <a
                        href={ex.callLetterUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800"
                      >
                        <Ticket className="w-3 h-3" /> Call Letter
                      </a>
                    ) : ex.localCallLetterFileId ? (
                      <button
                        type="button"
                        onClick={() =>
                          ex.localCallLetterFileId &&
                          void openLocalAttachmentInNewTab(ex.localCallLetterFileId)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        <Paperclip className="w-3 h-3" /> Local Admit
                      </button>
                    ) : isSafeUrl(ex.admitCardPortalUrl) ? (
                      <a
                        href={ex.admitCardPortalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={ex.admitCardPortalLabel || 'Open official admit card portal'}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          ex.admitCard === 'Downloaded' || ex.admitCard === 'Available'
                            ? 'text-emerald-700 hover:text-emerald-800'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Ticket className="w-3 h-3" />{' '}
                        {ex.admitCard === 'Downloaded' || ex.admitCard === 'Available'
                          ? 'Call Letter PDF'
                          : ex.admitCard}
                      </a>
                    ) : (
                      <span className="text-[11px] text-slate-500">— {ex.admitCard}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <select
                    aria-label={`Status for ${ex.name}`}
                    value={ex.status}
                    onChange={(e) => onInlineUpdate(ex.id, 'status', e.target.value as ExamStatus)}
                    className={`text-xs font-medium rounded-lg border px-2 py-1 bg-white/55 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer ${statusBadgeClass(
                      ex.status
                    )}`}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-3.5 align-top">
                  <select
                    aria-label={`Result for ${ex.name}`}
                    value={ex.result}
                    onChange={(e) => onInlineUpdate(ex.id, 'result', e.target.value as ResultStatus)}
                    className={`text-xs font-medium rounded-lg border px-2 py-1 bg-white/55 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer ${resultBadgeClass(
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
                    <div className="text-[11px] text-slate-500 mt-1">{ex.expectedResultDate}</div>
                  )}
                </td>
                <td className="px-3 py-3.5 align-top text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onEditExam(ex.id)}
                    className="p-1.5 text-blue-700 hover:bg-blue-500/15 rounded-lg cursor-pointer"
                    title="Edit details"
                    aria-label={`Edit ${ex.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteExam(ex.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-500/12 rounded-lg cursor-pointer"
                    title="Delete exam"
                    aria-label={`Delete ${ex.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
