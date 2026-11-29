'use client';

import React from 'react';
import type { ProjectBoardStats } from '@/src/lib/meizito/project-stats';

type Props = {
  projectName: string;
  stats: ProjectBoardStats;
  meetingUrl?: string;
};

export default function ProjectStatsAside({ projectName, stats, meetingUrl }: Props) {
  return (
    <aside className="nexa-card p-4 space-y-4 h-fit" dir="rtl" data-testid="project-stats-aside">
      <StatsHeader projectName={projectName} meetingUrl={meetingUrl} />
      <div>
        <p className="text-[10px] font-bold text-gray-500 mb-1">وضعیت کل پروژه</p>
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full bg-nexa-accent transition-all"
            style={{ width: `${stats.percentDone}%` }}
          />
        </div>
        <p className="text-[10px] text-gray-500 font-fa-num mt-1">
          {stats.percentDone}% — {stats.total - stats.done} وظیفه باقی‌مانده از {stats.total}
        </p>
      </div>
      <StatGrid
        title="وظایف من"
        total={stats.mineTotal}
        done={stats.mineDone}
        percent={stats.percentMine}
        overdue={0}
        withTime={0}
        withoutTime={stats.mineTotal}
      />
      <StatGrid
        title="وظایف دیگران"
        total={stats.othersTotal}
        done={stats.othersDone}
        percent={stats.othersTotal ? Math.round((stats.othersDone / stats.othersTotal) * 100) : 0}
        overdue={stats.overdue}
        withTime={stats.withTime}
        withoutTime={stats.withoutTime}
      />
    </aside>
  );
}

function StatsHeader({ projectName, meetingUrl }: { projectName: string; meetingUrl?: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h3 className="text-sm font-black text-gray-900">{projectName}</h3>
      {meetingUrl && (
        <a
          href={meetingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] font-bold text-white bg-emerald-600 px-2 py-1 rounded-lg"
        >
          جلسه آنلاین
        </a>
      )}
    </div>
  );
}

function StatGrid({
  title,
  total,
  done,
  percent,
  overdue,
  withTime,
  withoutTime,
}: {
  title: string;
  total: number;
  done: number;
  percent: number;
  overdue: number;
  withTime: number;
  withoutTime: number;
}) {
  return (
    <div className="border-t border-nexa-border/40 pt-3">
      <p className="text-xs font-bold text-gray-800 mb-2">{title}</p>
      <div className="grid grid-cols-2 gap-2 text-[10px] font-fa-num">
        <span className="text-gray-600">انجام‌شده: {done}</span>
        <span className="text-gray-600">معوق: {overdue}</span>
        <span className="text-gray-600">زمان‌دار: {withTime}</span>
        <span className="text-gray-600">بدون زمان: {withoutTime}</span>
      </div>
      <p className="text-[10px] text-nexa-accent font-bold mt-1">{percent}% از {total}</p>
    </div>
  );
}