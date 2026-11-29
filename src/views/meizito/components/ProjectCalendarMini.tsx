'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MeizitoCard } from '@/src/types/meizito';
import {
  buildJalaliMonthGrid,
  formatJalaliMonthYear,
  shiftJalaaliMonth,
  toJalaaliParts,
  WEEKDAY_LABELS_FA,
} from '@/src/lib/meizito/calendarGrid';

type Props = {
  cards: MeizitoCard[];
  boardId: string;
};

export default function ProjectCalendarMini({ cards, boardId }: Props) {
  const anchor = useMemo(() => toJalaaliParts(new Date()), []);
  const [jy, setJy] = useState(anchor.jy);
  const [jm, setJm] = useState(anchor.jm);

  const cells = useMemo(() => buildJalaliMonthGrid(jy, jm), [jy, jm]);

  const byDate = useMemo(() => {
    const map = new Map<string, MeizitoCard[]>();
    for (const c of cards.filter((x) => x.boardId === boardId && x.dueDate)) {
      const key = c.dueDate.slice(0, 10);
      const arr = map.get(key) ?? [];
      arr.push(c);
      map.set(key, arr);
    }
    return map;
  }, [cards, boardId]);

  const shift = (dir: -1 | 1) => {
    const next = shiftJalaaliMonth(jy, jm, dir);
    setJy(next.jy);
    setJm(next.jm);
  };

  const todayKey = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-3" dir="rtl" data-testid="project-calendar-mini">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => shift(1)} className="p-1 rounded-lg hover:bg-gray-100" aria-label="ماه بعد">
          <ChevronRight size={18} />
        </button>
        <p className="text-sm font-black text-gray-900">{formatJalaliMonthYear(jy, jm)}</p>
        <button type="button" onClick={() => shift(-1)} className="p-1 rounded-lg hover:bg-gray-100" aria-label="ماه قبل">
          <ChevronLeft size={18} />
        </button>
      </div>
      <WeekHeader />
      <MonthGrid cells={cells} byDate={byDate} todayKey={todayKey} />
    </div>
  );
}

function WeekHeader() {
  return (
    <div className="grid grid-cols-7 gap-1 text-[9px] font-bold text-gray-500 text-center">
      {WEEKDAY_LABELS_FA.map((d) => (
        <span key={d}>{d}</span>
      ))}
    </div>
  );
}

function MonthGrid({
  cells,
  byDate,
  todayKey,
}: {
  cells: ReturnType<typeof buildJalaliMonthGrid>;
  byDate: Map<string, MeizitoCard[]>;
  todayKey: string;
}) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {cells.map((cell) => {
        const list = byDate.get(cell.dateKey) ?? [];
        const isToday = cell.dateKey === todayKey;
        return (
          <div
            key={cell.dateKey}
            className={`min-h-[4.5rem] rounded-lg border p-1 text-[9px] ${
              cell.inMonth ? 'bg-white border-nexa-border/40' : 'bg-gray-50 border-transparent opacity-50'
            } ${isToday ? 'ring-2 ring-teal-500' : ''}`}
          >
            <span className="font-fa-num font-bold text-gray-700 block">{cell.jalaliDay}</span>
            <ul className="mt-0.5 space-y-0.5">
              {list.slice(0, 2).map((c) => (
                <li key={c.id} className="truncate text-nexa-accent font-bold" title={c.title}>
                  {c.title}
                </li>
              ))}
              {list.length > 2 && <li className="text-gray-400">+{list.length - 2}</li>}
            </ul>
          </div>
        );
      })}
    </div>
  );
}