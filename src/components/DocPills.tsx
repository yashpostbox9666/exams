import { Download, ExternalLink, FileText, FileX, Paperclip, Ticket } from 'lucide-react';
import type { Exam } from '../types/exam';
import { admitCardBadgeClass, isSafeUrl } from '../utils/examHelpers';
import { openLocalAttachmentInNewTab } from '../utils/localFileStore';

export function DocPills({ exam }: { exam: Exam }) {
  const hasApp = isSafeUrl(exam.applicationUrl);
  const hasCL = isSafeUrl(exam.callLetterUrl);
  const hasLocalApp = Boolean(exam.localAppFileId);
  const hasLocalCL = Boolean(exam.localCallLetterFileId);
  const hasPortal = isSafeUrl(exam.admitCardPortalUrl);
  const portalLabel =
    exam.admitCardPortalLabel ||
    (exam.admitCard === 'Available'
      ? 'Download Call Letter'
      : exam.admitCard === 'Downloaded'
        ? 'Portal Re-Download'
        : 'Official Portal');

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {hasApp ? (
        <a
          href={exam.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-500/12 hover:bg-indigo-500/25 text-blue-700 border border-blue-400/35 transition-colors"
        >
          <FileText className="w-3 h-3" />
          <span>Application PDF</span>
          <ExternalLink className="w-2.5 h-2.5 opacity-70" />
        </a>
      ) : hasLocalApp ? (
        <button
          type="button"
          onClick={() => exam.localAppFileId && void openLocalAttachmentInNewTab(exam.localAppFileId)}
          title={exam.localAppFileName || 'Open attached application file'}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-500/12 hover:bg-indigo-500/25 text-blue-700 border border-blue-400/35 transition-colors cursor-pointer"
        >
          <Paperclip className="w-3 h-3" />
          <span>Local App File</span>
        </button>
      ) : (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/70 text-slate-500 border border-slate-200/85">
          <FileX className="w-3 h-3" />
          <span>No App PDF</span>
        </span>
      )}

      {hasCL ? (
        <a
          href={exam.callLetterUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/12 hover:bg-emerald-500/25 text-emerald-700 border border-emerald-500/35 transition-colors"
        >
          <Ticket className="w-3 h-3" />
          <span>Call Letter PDF</span>
          <ExternalLink className="w-2.5 h-2.5 opacity-70" />
        </a>
      ) : hasLocalCL ? (
        <button
          type="button"
          onClick={() =>
            exam.localCallLetterFileId && void openLocalAttachmentInNewTab(exam.localCallLetterFileId)
          }
          title={exam.localCallLetterFileName || 'Open attached call letter file'}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/12 hover:bg-emerald-500/25 text-emerald-700 border border-emerald-500/35 transition-colors cursor-pointer"
        >
          <Paperclip className="w-3 h-3" />
          <span>Local Call Letter</span>
        </button>
      ) : (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${admitCardBadgeClass(
            exam.admitCard
          )}`}
        >
          <Ticket className="w-3 h-3" />
          <span>{exam.admitCard}</span>
        </span>
      )}

      {hasPortal && (
        <a
          href={exam.admitCardPortalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
            exam.admitCard === 'Available'
              ? 'bg-orange-500/15 hover:bg-orange-500/28 text-orange-800 border-orange-400/50'
              : 'bg-slate-900/6 hover:bg-slate-900/14 text-slate-800 border-slate-300/85'
          }`}
        >
          <Download className="w-3 h-3" />
          <span>{portalLabel}</span>
          <ExternalLink className="w-2.5 h-2.5 opacity-70" />
        </a>
      )}
    </div>
  );
}
