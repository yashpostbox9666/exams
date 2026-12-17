import { useState } from 'react';
import { CalendarDays, Clock, FileStack, LayoutGrid, Search, SlidersHorizontal, Table, X } from 'lucide-react';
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
  { id: 'Upcoming', label: 'Upcoming' },
  { id: 'All', label: 'All' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Awaited', label: 'Awaited' },
  { id: 'HasCallLetter', label: 'Call Letter' },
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
  const [showFilters, setShowFilters] = useState(false);
  const hasExtraFilter = categoryFilter !== 'All' || sort !== 'dateAsc';

  return (
    <section className="glass-panel rounded-2xl p-3 sm:p-3.5 space-y-2.5">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="searchInput"
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search exams, venue, roll no..."
              className="w-full pl-9 pr-8 py-2 text-sm bg-white/80 text-slate-900 placeholder-slate-500 border border-slate-300/75 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/60 focus:border-indigo-400"
            />
            {search.length > 0 && (
              <button
                id="btnClearSearch"
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            id="btnToggleFilters"
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
              showFilters || hasExtraFilter
                ? 'bg-slate-900 text-amber-200 border-slate-800'
                : 'bg-white/80 text-slate-700 border-slate-300/75 hover:bg-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Filter</span>
          </button>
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
                className={`view-btn px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all cursor-pointer ${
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

      {showFilters && (
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 pt-2 border-t border-slate-200/70">
          <select
            id="categoryFilter"
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value as ExamCategory | 'All')}
            className="w-full sm:w-auto text-xs sm:text-sm bg-white/80 border border-slate-300/80 rounded-xl px-2.5 sm:px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
            className="w-full sm:w-auto text-xs sm:text-sm bg-white/80 border border-slate-300/80 rounded-xl px-2.5 sm:px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="dateAsc">Date: Soonest First</option>
            <option value="dateDesc">Date: Latest First</option>
            <option value="nameAsc">Name: A–Z</option>
            <option value="status">Status Priority</option>
          </select>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
        <div id="statusPills" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 min-w-0">
          {STATUS_PILLS.map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onStatusFilterChange(pill.id)}
                className={`status-pill px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  active
                    ? 'royal-btn-primary'
                    : 'bg-white/80 text-slate-600 border border-slate-200/85 hover:text-slate-900'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
        <span id="resultsCountLabel" className="text-[11px] font-mono-code text-slate-600 shrink-0 whitespace-nowrap">
          {filteredCount} / {totalCount} exams
        </span>
      </div>
    </section>
  );
}
