'use client';

import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3, Users, MessageSquare, Mail } from 'lucide-react';
import { useMeizito } from '@/src/context/MeizitoContext';

function buildLast30DaysSeries(items: { createdAt: string }[]) {
  const buckets: Record<string, number> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    buckets[d.toISOString().slice(0, 10)] = 0;
  }
  for (const item of items) {
    const key = item.createdAt?.slice(0, 10);
    if (key && key in buckets) buckets[key]! += 1;
  }
  return Object.entries(buckets).map(([date, count]) => ({
    date: date.slice(5),
    count,
  }));
}

export default function MonitoringPanel() {
  const { cards, columns, activeBoardId, boards, messages, letters, listTeamDirectory } = useMeizito();

  const team = useMemo(() => listTeamDirectory('all'), [listTeamDirectory]);

  const stats = useMemo(() => {
    const safeCards = cards ?? [];
    const safeColumns = columns ?? [];
    const bc = safeCards.filter((c) => c.boardId === activeBoardId);
    const cols = safeColumns
      .filter((c) => c.boardId === activeBoardId)
      .sort((a, b) => a.order - b.order);
    return cols.map((col) => {
      const cardIds = col.cardIds ?? [];
      return {
        title: col.title,
        count: cardIds.length,
      };
    });
  }, [cards, columns, activeBoardId]);

  const total = (cards ?? []).filter((c) => c.boardId === activeBoardId).length;
  const chatSeries = useMemo(() => buildLast30DaysSeries(messages ?? []), [messages]);
  const letterSeries = useMemo(() => buildLast30DaysSeries(letters ?? []), [letters]);

  return (
    <div className="space-y-6" dir="rtl" data-testid="meizito-monitoring">
      <p className="text-xs text-gray-500">مانیتورینگ میزکار — parity میزیتو (۳۰ روز گذشته)</p>

      <div className="flex flex-wrap gap-3">
        <div className="nexa-card p-4 flex items-center gap-3 min-w-[140px]">
          <Users className="text-nexa-accent" size={22} />
          <div>
            <p className="text-[10px] font-bold text-gray-500">اعضا</p>
            <p className="text-xl font-black font-fa-num text-gray-900">{team.length}</p>
          </div>
        </div>
        <div className="nexa-card p-4 flex items-center gap-3 min-w-[140px]">
          <MessageSquare className="text-blue-600" size={22} />
          <div>
            <p className="text-[10px] font-bold text-gray-500">پیام‌ها (۳۰ روز)</p>
            <p className="text-xl font-black font-fa-num text-gray-900">
              {chatSeries.reduce((a, b) => a + b.count, 0)}
            </p>
          </div>
        </div>
        <div className="nexa-card p-4 flex items-center gap-3 min-w-[140px]">
          <Mail className="text-amber-600" size={22} />
          <div>
            <p className="text-[10px] font-bold text-gray-500">نامه‌ها (۳۰ روز)</p>
            <p className="text-xl font-black font-fa-num text-gray-900">
              {letterSeries.reduce((a, b) => a + b.count, 0)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="nexa-card p-4">
          <p className="text-xs font-bold text-gray-700 mb-3">گفتگوها — ۳۰ روز گذشته</p>
          <TrendChart series={chatSeries} stroke="#2563eb" />
        </div>
        <div className="nexa-card p-4">
          <p className="text-xs font-bold text-gray-700 mb-3">نامه‌ها — ۳۰ روز گذشته</p>
          <TrendChart series={letterSeries} stroke="#f59e0b" />
        </div>
      </div>

      <div className="nexa-card p-6 flex items-center gap-3">
        <BarChart3 className="text-nexa-accent" size={28} />
        <div>
          <p className="text-sm font-black text-gray-900">
            بورد فعال: {boards.find((b) => b.id === activeBoardId)?.name ?? '—'}
          </p>
          <p className="text-2xl font-black font-fa-num text-nexa-accent mt-1">{total} وظیفه</p>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.title} className="nexa-card p-4">
            <p className="text-xs font-bold text-gray-500">{s.title}</p>
            <p className="text-xl font-black font-fa-num text-gray-900 mt-2">{s.count}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TrendChart({ series, stroke }: { series: { date: string; count: number }[]; stroke: string }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series}>
          <XAxis dataKey="date" tick={{ fontSize: 9 }} interval={4} />
          <YAxis allowDecimals={false} width={28} tick={{ fontSize: 9 }} />
          <Tooltip />
          <Line type="monotone" dataKey="count" stroke={stroke} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}