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
    iconClass: string;
    icon: typeof Layers;
  }> = [
    {
      filter: 'Upcoming',
      label: 'Upcoming',
      value: kpi.upcoming,
      valueClass: 'text-orange-700',
      iconClass: 'text-orange-600',
      icon: CalendarClock
    },
    {
      filter: 'Awaited',
      label: 'Awaited',
      value: kpi.awaited,
      valueClass: 'text-sky-700',
      iconClass: 'text-sky-600',
      icon: Hourglass
    },
    {
      filter: 'Completed',
      label: 'Completed',
      value: kpi.completed,
      valueClass: 'text-emerald-700',
      iconClass: 'text-emerald-600',
      icon: CheckCircle2
    },
    {
      filter: 'All',
      label: 'Total',
      value: kpi.total,
      valueClass: 'text-slate-900',
      iconClass: 'text-blue-700',
      icon: Layers
    }
  ];

  return (
    <section className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Exam Summary Metrics">
      {cards.map((card) => {
        const Icon = card.icon;
        const isActive = activeStatusFilter === card.filter;
        return (
          <button
            key={card.filter}
            type="button"
            onClick={() => onSelectFilter(card.filter)}
            className={`glass-card rounded-xl px-2.5 py-2 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2 text-center sm:text-left focus:outline-none cursor-pointer ${
              isActive ? 'ring-2 ring-amber-400/80 bg-white/75' : ''
            }`}
          >
            <span className="inline-flex items-center justify-center sm:justify-start gap-1.5 text-[10px] sm:text-xs font-semibold text-slate-600 truncate">
              <Icon className={`w-3.5 h-3.5 shrink-0 hidden sm:inline ${card.iconClass}`} />
              <span>{card.label}</span>
            </span>
            <span className={`font-display text-lg sm:text-2xl font-bold leading-none ${card.valueClass}`}>
              {card.value}
            </span>
          </button>
        );
      })}
    </section>
  );
}
