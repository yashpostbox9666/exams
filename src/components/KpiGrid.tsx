import { CalendarClock, CheckCircle2, Hourglass, Layers } from 'lucide-react';
import type { Exam, StatusFilter } from '../types/exam';
import { computeExamKPIs } from '../utils/examHelpers';

interface KpiGridProps {
  exams: Exam[];
  activeStatusFilter: StatusFilter;
  onSelectFilter: (filter: StatusFilter) => void;
}

export function KpiGrid({ exams, activeStatusFilter, onSelectFilter }: KpiGridProps) {
  const kpi = computeExamKPIs(exams);

  const cards: Array<{
    filter: StatusFilter;
    label: string;
    value: number;
    valueClass: string;
    note: string;
    accentLine: string;
    iconBg: string;
    icon: typeof Layers;
  }> = [
    {
      filter: 'All',
      label: 'Total Tracked',
      value: kpi.total,
      valueClass: 'text-slate-900',
      note: `${kpi.appCount} apps • ${kpi.callLetterCount} call letters`,
      accentLine: 'via-amber-500/75',
      iconBg: 'bg-blue-500/12 text-blue-700 border-blue-200',
      icon: Layers
    },
    {
      filter: 'Upcoming',
      label: 'Upcoming / Applied',
      value: kpi.upcoming,
      valueClass: 'text-orange-700',
      note: 'Active exam pipeline',
      accentLine: 'via-amber-500/85',
      iconBg: 'bg-orange-500/12 text-orange-700 border-orange-300/50',
      icon: CalendarClock
    },
    {
      filter: 'Awaited',
      label: 'Results Awaited',
      value: kpi.awaited,
      valueClass: 'text-sky-700',
      note: 'Written, awaiting score',
      accentLine: 'via-sky-500/75',
      iconBg: 'bg-sky-500/12 text-sky-700 border-sky-300/50',
      icon: Hourglass
    },
    {
      filter: 'Completed',
      label: 'Completed',
      value: kpi.completed,
      valueClass: 'text-emerald-700',
      note: `${kpi.qualified} qualified / selected`,
      accentLine: 'via-emerald-500/75',
      iconBg: 'bg-emerald-500/12 text-emerald-700 border-emerald-300/60',
      icon: CheckCircle2
    }
  ];

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4" aria-label="Exam Summary Metrics">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeStatusFilter === card.filter;
        return (
          <button
            key={card.filter}
            type="button"
            onClick={() => onSelectFilter(card.filter)}
            className={`kpi-btn text-left glass-card rounded-2xl p-3 sm:p-4 relative overflow-hidden focus:outline-none cursor-pointer ${
              isActive ? 'ring-2 ring-amber-400/70' : ''
            }`}
          >
            <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent ${card.accentLine} to-transparent`} />
            <div className="flex items-start justify-between gap-1.5">
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider sm:tracking-widest text-slate-600 leading-tight">
                {card.label}
              </span>
              <span className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center shrink-0 ${card.iconBg}`}>
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className={`font-display mt-2 sm:mt-2.5 text-2xl sm:text-3xl font-bold ${card.valueClass}`}>{card.value}</p>
            <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5 sm:mt-1 truncate">{card.note}</p>
          </button>
        );
      })}
    </section>
  );
}
