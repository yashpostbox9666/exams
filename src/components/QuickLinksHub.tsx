import { Compass, ExternalLink, Eye, FileText, FolderHeart, Palette, Table, Ticket } from 'lucide-react';
import { QUICK_LINKS } from '../data/exams';

export function QuickLinksHub() {
  return (
    <section
      className="glass-panel rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-2.5"
      aria-label="Quick Links Hub"
    >
      <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-700 shrink-0">
        <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-600" />
        <span>Quick Links</span>
      </div>
      <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 -mx-0.5 px-0.5">
        <a
          href={QUICK_LINKS.canvaEdit}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold glass-chip border-amber-500/55 text-amber-900 transition-all shadow-sm shrink-0 whitespace-nowrap"
        >
          <Palette className="w-3.5 h-3.5 text-orange-700" />
          <span>Open in Canva (Edit)</span>
          <ExternalLink className="w-3 h-3 opacity-75" />
        </a>
        <a
          href={QUICK_LINKS.canvaView}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/75 hover:bg-white/45 backdrop-blur-md text-slate-800 border border-slate-300/80 transition-colors shrink-0 whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5 text-violet-700" />
          <span>Canva View Link</span>
        </a>
        <a
          href={QUICK_LINKS.masterSheet}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/75 hover:bg-white/45 backdrop-blur-md text-slate-800 border border-slate-300/80 transition-colors shrink-0 whitespace-nowrap"
        >
          <Table className="w-3.5 h-3.5 text-emerald-600" />
          <span>Master Sheet</span>
        </a>
        <a
          href={QUICK_LINKS.applications}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/75 hover:bg-white/45 backdrop-blur-md text-slate-800 border border-slate-300/80 transition-colors shrink-0 whitespace-nowrap"
        >
          <FileText className="w-3.5 h-3.5 text-blue-600" />
          <span>Applications</span>
        </a>
        <a
          href={QUICK_LINKS.callLetters}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/75 hover:bg-white/45 backdrop-blur-md text-slate-800 border border-slate-300/80 transition-colors shrink-0 whitespace-nowrap"
        >
          <Ticket className="w-3.5 h-3.5 text-sky-600" />
          <span>Call Letters</span>
        </a>
        <a
          href={QUICK_LINKS.yashwanthDrive}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/75 hover:bg-white/45 backdrop-blur-md text-slate-800 border border-slate-300/80 transition-colors shrink-0 whitespace-nowrap"
        >
          <FolderHeart className="w-3.5 h-3.5 text-orange-600" />
          <span>yashwanth Drive</span>
        </a>
      </div>
    </section>
  );
}
