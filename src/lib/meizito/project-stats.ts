import type { MeizitoCard, MeizitoColumn } from '@/src/types/meizito';

export type ProjectBoardStats = {
  total: number;
  done: number;
  overdue: number;
  withTime: number;
  withoutTime: number;
  mineTotal: number;
  mineDone: number;
  othersTotal: number;
  othersDone: number;
  percentDone: number;
  percentMine: number;
};

function isDoneColumnTitle(title: string): boolean {
  const t = title.trim();
  return /انجام\s*شده|done|complete/i.test(t);
}

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function computeBoardStats(
  boardId: string | undefined,
  cards: MeizitoCard[],
  columns: MeizitoColumn[],
  currentUserName: string
): ProjectBoardStats {
  if (!boardId) {
    return {
      total: 0,
      done: 0,
      overdue: 0,
      withTime: 0,
      withoutTime: 0,
      mineTotal: 0,
      mineDone: 0,
      othersTotal: 0,
      othersDone: 0,
      percentDone: 0,
      percentMine: 0,
    };
  }
  const bc = cards.filter((c) => c.boardId === boardId);
  const boardCols = columns.filter((c) => c.boardId === boardId);
  const doneCol = boardCols.find((c) => isDoneColumnTitle(c.title));
  const doneIds = new Set(doneCol?.cardIds ?? []);
  const today = todayDateKey();

  const done = bc.filter((c) => doneIds.has(c.id)).length;
  const withTime = bc.filter((c) => Boolean(c.dueDate || c.dueTime)).length;
  const withoutTime = bc.length - withTime;
  const overdue = bc.filter(
    (c) => c.dueDate && c.dueDate < today && !doneIds.has(c.id)
  ).length;

  const mine = bc.filter((c) => c.assignee === currentUserName);
  const others = bc.filter((c) => c.assignee !== currentUserName);
  const mineDone = mine.filter((c) => doneIds.has(c.id)).length;
  const othersDone = others.filter((c) => doneIds.has(c.id)).length;

  const total = bc.length;
  const percentDone = total > 0 ? Math.round((done / total) * 100) : 0;
  const percentMine = mine.length > 0 ? Math.round((mineDone / mine.length) * 100) : 0;

  return {
    total,
    done,
    overdue,
    withTime,
    withoutTime,
    mineTotal: mine.length,
    mineDone,
    othersTotal: others.length,
    othersDone,
    percentDone,
    percentMine,
  };
}