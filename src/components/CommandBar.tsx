import { CalendarDays, Clock, FileStack, LayoutGrid, Search, Table, X } from 'lucide-react';
import type { ExamCategory, SortOption, StatusFilter, ViewMode } from '../types/exam';

interface CommandBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  categoryFilter: ExamCategory | 'All';
  onCategoryChange: (val: ExamCategory | 'All') => void;
  sort: SortOption;
  onSortChange: (val: SortOption) => void;
  view: ViewMode;
  onViewChange: (val: ViewMode) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (val: StatusFilter) => void;
  filteredCount: number;
  totalCount: number;
}

const VIEW_TABS: Array<{ id: ViewMode; label: string; shortLabel: string; icon: typeof LayoutGrid }> = [
  { id: 'cards', label: 'Cards', shortLabel: 'Cards', icon: LayoutGrid },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Cal', icon: CalendarDays },
  { id: 'table', label: 'Table', shortLabel: 'Table', icon: Table },
  { id: 'timeline', label: 'Timeline', shortLabel: 'List', icon: Clock },
  { id: 'vault', label: 'Vault', shortLabel: 'Vault', icon: FileStack }
];

const STATUS_PILLS: Array<{ id: StatusFilter; label: string }> = [
  { id: 'All', label: 'All' },
  { id: 'Upcoming', label: 'Upcoming / Applied' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Awaited', label: 'Results Awaited' },
  { id: 'HasCallLetter', label: 'Has Call Letter' },
  { id: 'Qualified', label: 'Qualified' },
  { id: 'Not Qualified', label: 'Not Qualified' }
];

export function CommandBar({
  search,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  sort,
  onSortChange,
  view,
  onViewChange,
  statusFilter,
  onStatusFilterChange,
  filteredCount,
  totalCount
}: CommandBarProps) {
  return (
    <section className="glass-panel rounded-2xl p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="searchInput"
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search exam, venue, roll no., reg no., shift, or notes..."
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-white/80 text-slate-900 placeholder-slate-500 border border-slate-300/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/70 focus:border-indigo-400"
          />
          {search.length > 0 && (
            <button
              id="btnClearSearch"
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2">
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <select
              id="categoryFilter"
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => onCategoryChange(e.target.value as ExamCategory | 'All')}
              className="w-full sm:w-auto text-xs sm:text-sm bg-white/50 backdrop-blur-md border border-white/80 shadow-sm rounded-xl px-2.5 sm:px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">All Categories</option>
              <option value="Banking & Insurance">Banking &amp; Insurance</option>
              <option value="Engineering / PSU">Engineering / PSU</option>
              <option value="SSC & Railways">SSC &amp; Railways</option>
              <option value="UPSC & Central">UPSC &amp; Central</option>
              <option value="Other">Other</option>
            </select>

            <select
              id="sortSelect"
              aria-label="Sort exams"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="w-full sm:w-auto text-xs sm:text-sm bg-white/50 backdrop-blur-md border border-white/80 shadow-sm rounded-xl px-2.5 sm:px-3 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="dateAsc">Date: Soonest First</option>
              <option value="dateDesc">Date: Latest First</option>
              <option value="nameAsc">Name: A–Z</option>
              <option value="status">Status Priority</option>
            </select>
          </div>

          <div
            className="grid grid-cols-5 sm:inline-flex w-full sm:w-auto bg-white/85 p-1 rounded-xl border border-slate-200/85 shrink-0"
            role="tablist"
            aria-label="View mode"
          >
            {VIEW_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = view === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onViewChange(tab.id)}
                  className={`view-btn px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-all cursor-pointer ${
                    active ? 'royal-btn-primary' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-200/85">
        <div id="statusPills" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {STATUS_PILLS.map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onStatusFilterChange(pill.id)}
                className={`status-pill px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'royal-btn-primary'
                    : 'bg-white/85 text-slate-600 border border-slate-200/85 hover:text-slate-800 hover:border-slate-300/85'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
        <span id="resultsCountLabel" className="text-xs font-mono-code text-slate-600">
          {filteredCount} / {totalCount} exam{totalCount === 1 ? '' : 's'}
        </span>
      </div>
    </section>
  );
}
