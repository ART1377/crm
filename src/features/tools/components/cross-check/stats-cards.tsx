'use client';

import type { CrossCheckStats } from '../../types/contacts-cross-check';

interface StatsCardsProps {
  stats: CrossCheckStats;
}

const CARDS = [
  { key: 'totalUnique', label: 'کل اشخاص یکتا', color: 'text-blue-600' },
  { key: 'shared', label: 'مشترک (در هر دو)', color: 'text-green-600' },
  { key: 'onlyA', label: 'فقط A', color: 'text-purple-600' },
  { key: 'onlyB', label: 'فقط B', color: 'text-orange-600' },
] as const;

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {CARDS.map((card) => (
        <div key={card.key} className="bg-card rounded-xl border p-3">
          <p className="text-muted-foreground text-xs">{card.label}</p>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${card.color}`}>
            {stats[card.key].toLocaleString('fa-IR')}
          </p>
        </div>
      ))}
    </div>
  );
}
