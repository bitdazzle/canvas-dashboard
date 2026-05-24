import type { Assignment, AssignmentStatus, DueBucket } from '@/types/canvas';

export function formatCST(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Invalid Date';
  return date.toLocaleString('en-US', {
    timeZone: 'America/Chicago',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

export function formatDueText(dueAt: string | null | undefined): string {
  if (!dueAt) return 'No due date';
  return `Due ${formatCST(dueAt)}`;
}

export function cleanCourseName(name: string): string {
  return (name ?? '').split('(')[0].replace(/-.*$/, '').trim();
}

export function normalizeStatus(assignment: Assignment): AssignmentStatus {
  const raw = String(assignment.status ?? assignment.workflow_state ?? 'pending').toLowerCase();
  if (['submitted', 'graded', 'done', 'completed', 'complete'].includes(raw)) return 'submitted';
  if (raw === 'missing') return 'missing';
  if (raw === 'late') return 'late';
  if (['unsubmitted', 'pending', 'todo'].includes(raw)) return 'pending';
  return raw;
}

export function statusClassName(status: AssignmentStatus): string {
  if (status === 'submitted') return 'status-submitted';
  if (status === 'missing') return 'status-missing';
  if (status === 'late') return 'status-late';
  if (status === 'pending') return 'status-pending';
  return 'status-neutral';
}

function startOfWeek(date: Date): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() - copy.getDay());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDays(date: Date, amount: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function endOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

export function formatDay(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export interface WeekBucket {
  label: 'This Week' | 'Next Week';
  ends: string;
  start: Date;
  end: Date;
}

export function getWeekBuckets(): WeekBucket[] {
  const now = new Date();
  const start = startOfWeek(now);
  const endThisWeek = endOfDay(addDays(start, 6));
  const startNextWeek = addDays(start, 7);
  const endNextWeek = endOfDay(addDays(start, 13));

  return [
    { label: 'This Week', ends: `Ends ${formatDay(endThisWeek)}`, start, end: endThisWeek },
    { label: 'Next Week', ends: `Ends ${formatDay(endNextWeek)}`, start: startNextWeek, end: endNextWeek },
  ];
}

export function getDueBucketLabel(dueAt: string | null | undefined): DueBucket {
  if (!dueAt) return null;
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return null;
  const bucket = getWeekBuckets().find((b) => due >= b.start && due <= b.end);
  return bucket?.label ?? null;
}

export function sortByDueDate(a: Assignment, b: Assignment): number {
  if (!a.due_at && b.due_at) return 1;
  if (a.due_at && !b.due_at) return -1;
  return new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime();
}

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export function filterRecentAssignments(assignments: Assignment[]): Assignment[] {
  const cutoff = new Date(Date.now() - ONE_YEAR_MS);
  return assignments.filter((a) => {
    const date = a.created_at ?? a.due_at;
    return date ? new Date(date) >= cutoff : false;
  });
}
