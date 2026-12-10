import { SearchX } from 'lucide-react';

interface EmptyStateProps {
  onResetFilters: () => void;
}

export function EmptyState({ onResetFilters }: EmptyStateProps) {
  return (
    <div className="glass-panel border-dashed border-slate-300/85 rounded-2xl p-10 text-center space-y-3">
      <div className="w-12 h-12 rounded-full bg-white/45 backdrop-blur-md text-slate-600 flex items-center justify-center mx-auto">
        <SearchX className="w-6 h-6" />
      </div>
      <div>
        <h3 className="font-display text-sm font-bold text-slate-900">No matching exams found</h3>
        <p className="text-xs text-slate-600 mt-1">
          Clear your search or filters, or add a new exam to your dossier.
        </p>
      </div>
      <button
        id="btnResetFiltersEmpty"
        type="button"
        onClick={onResetFilters}
        className="px-4 py-2 text-xs font-semibold text-blue-800 bg-blue-500/15 hover:bg-indigo-500/30 border border-blue-400/35 rounded-lg cursor-pointer"
      >
        Clear Filters
      </button>
    </div>
  );
}
