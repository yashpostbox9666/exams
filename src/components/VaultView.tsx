import {
  Archive,
  BadgeCheck,
  ExternalLink,
  Files,
  FileText,
  FolderHeart,
  HardDrive,
  Palette,
  Table2,
  Ticket
} from 'lucide-react';
import { DRIVE_FOLDERS } from '../data/exams';
import type { DriveFolder, Exam } from '../types/exam';
import { isSafeUrl } from '../utils/examHelpers';
import { DocPills } from './DocPills';
import { EmptyState } from './EmptyState';

interface VaultViewProps {
  exams: Exam[];
  onResetFilters: () => void;
}

const ACCENT_MAP: Record<DriveFolder['accent'], string> = {
  amber: 'text-orange-700 bg-orange-500/12 border-orange-400/35',
  indigo: 'text-blue-700 bg-blue-500/12 border-blue-400/35',
  emerald: 'text-emerald-700 bg-emerald-500/12 border-emerald-500/30',
  violet: 'text-violet-700 bg-violet-500/12 border-violet-400/35',
  cyan: 'text-sky-700 bg-sky-500/12 border-sky-400/40',
  rose: 'text-rose-700 bg-rose-500/12 border-rose-400/40'
};

const ICON_MAP: Record<DriveFolder['icon'], typeof Palette> = {
  palette: Palette,
  'folder-heart': FolderHeart,
  'file-text': FileText,
  ticket: Ticket,
  archive: Archive,
  'table-2': Table2,
  'badge-check': BadgeCheck
};

export function VaultView({ exams, onResetFilters }: VaultViewProps) {
  const docExams = exams.filter(
    (e) =>
      isSafeUrl(e.applicationUrl) ||
      isSafeUrl(e.callLetterUrl) ||
      Boolean(e.localAppFileId) ||
      Boolean(e.localCallLetterFileId)
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-slate-600 mb-3 flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-orange-600" />
          <span>Google Drive Shared Folders &amp; Master Files</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {DRIVE_FOLDERS.map((folder) => {
            const Icon = ICON_MAP[folder.icon];
            return (
              <a
                key={folder.title}
                href={folder.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-card rounded-xl p-4 flex items-center gap-3.5 group"
              >
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    ACCENT_MAP[folder.accent]
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-bold text-slate-900 group-hover:text-orange-700 transition-colors truncate">
                    {folder.title}
                  </div>
                  <div className="text-xs text-slate-600 truncate">{folder.subtitle}</div>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-slate-900 shrink-0" />
              </a>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-slate-600 mb-3 flex items-center gap-2">
          <Files className="w-4 h-4 text-blue-600" />
          <span>Linked Exam Applications &amp; Call Letters ({docExams.length})</span>
        </h2>

        {docExams.length === 0 ? (
          <EmptyState onResetFilters={onResetFilters} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {docExams.map((ex) => (
              <div
                key={ex.id}
                className="glass-panel rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-slate-900 truncate">{ex.name}</div>
                  <div className="text-xs text-slate-600 truncate">
                    {ex.examDateText || 'TBA'}
                    {ex.regNumber ? ` • Reg: ${ex.regNumber}` : ''}
                  </div>
                </div>
                <div className="shrink-0">
                  <DocPills exam={ex} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
