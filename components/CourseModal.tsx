'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Assignment, ApiResponse } from '@/types/canvas';
import { formatCST } from '@/lib/utils';

type FilterValue = 'date' | 'group';
type SortCol = 'name' | 'due' | 'created' | 'updated' | 'action';
type SortDir = 'asc' | 'desc';

interface SortState {
  col: SortCol;
  dir: SortDir;
}

interface CourseModalProps {
  courseId: number | null;
  courseTitle: string;
  onClose: () => void;
  onViewAssignment: (courseId: number, assignmentId: number) => void;
}

function sortAssignments(items: Assignment[], col: SortCol, dir: SortDir): Assignment[] {
  const d = dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (col === 'name') return (a.name ?? '').localeCompare(b.name ?? '') * d;
    if (col === 'due') {
      if (!a.due_at && b.due_at) return 1 * d;
      if (a.due_at && !b.due_at) return -1 * d;
      return (new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime()) * d;
    }
    if (col === 'created') return (new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime()) * d;
    if (col === 'updated') return (new Date(a.updated_at ?? 0).getTime() - new Date(b.updated_at ?? 0).getTime()) * d;
    return ((Number(a.id) || 0) - (Number(b.id) || 0)) * d;
  });
}

const COLUMNS: { key: SortCol; label: string; cls: string }[] = [
  { key: 'name', label: 'Name', cls: 'col-name' },
  { key: 'due', label: 'Due', cls: 'col-due' },
  { key: 'created', label: 'Created', cls: 'col-created' },
  { key: 'updated', label: 'Updated', cls: 'col-updated' },
  { key: 'action', label: 'Link', cls: 'col-action' },
];

interface AccordionSection {
  id: string;
  title: string;
  items: Assignment[];
}

export default function CourseModal({ courseId, courseTitle, onClose, onViewAssignment }: CourseModalProps) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterValue>('date');
  const [sortStates, setSortStates] = useState<Record<string, SortState>>({});
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());

  const fetchAssignments = useCallback(async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/courses/${id}/assignments`);
      const result: ApiResponse<Assignment[]> = await response.json();
      if (result.success && Array.isArray(result.data)) {
        const filtered = result.data.filter(
          (a) => (a.assignment_group_name ?? '').toLowerCase() !== 'imported assignments',
        );
        setAssignments(filtered);
        setOpenSections(new Set(['due-upcoming']));
      } else {
        setError('No assignments found for this course.');
      }
    } catch {
      setError('Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (courseId !== null) fetchAssignments(courseId);
  }, [courseId, fetchAssignments]);

  if (courseId === null) return null;

  const now = new Date();
  let sections: AccordionSection[] = [];

  if (filter === 'group') {
    const groups: Record<string, Assignment[]> = {};
    assignments.forEach((a) => {
      const g = a.assignment_group_name ?? 'Other';
      if (!groups[g]) groups[g] = [];
      groups[g].push(a);
    });
    sections = Object.keys(groups)
      .sort()
      .map((g) => ({ id: `group-${g}`, title: g, items: groups[g] }));
  } else {
    const due = assignments.filter((a) => !a.due_at || new Date(a.due_at) >= now);
    const past = assignments.filter((a) => a.due_at && new Date(a.due_at) < now);
    if (due.length > 0) sections.push({ id: 'due-upcoming', title: 'Due', items: due });
    if (past.length > 0) sections.push({ id: 'past-assignments', title: 'Past Assignments', items: past });
  }

  function toggleSection(id: string) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleSort(sectionId: string, col: SortCol) {
    setSortStates((prev) => {
      const current = prev[sectionId] ?? { col: 'due', dir: 'asc' };
      return {
        ...prev,
        [sectionId]: {
          col,
          dir: current.col === col ? (current.dir === 'asc' ? 'desc' : 'asc') : 'asc',
        },
      };
    });
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={courseTitle}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-content">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <h2 id="modal-course-title" style={{ margin: 0 }}>{courseTitle}</h2>
            <select
              id="assignment-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterValue)}
              aria-label="Filter assignments"
              style={{ padding: '0.25rem', borderRadius: 4, border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-primary)', marginRight: '1rem' }}
            >
              <option value="date">By Due Status</option>
              <option value="group">By Assignment Group</option>
            </select>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close modal" type="button">&times;</button>
        </div>

        <div className="modal-body">
          <h3>Assignments</h3>
          <div className="assignments-list">
            {loading && <div className="skeleton-item" style={{ height: 100 }} />}
            {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
            {!loading && !error && assignments.length === 0 && (
              <div className="empty-state" style={{ padding: '2rem' }}>
                <p>No assignments found for this course.</p>
              </div>
            )}
            {!loading && !error && sections.map((section, index) => {
              const sortState = sortStates[section.id] ?? { col: 'due', dir: 'asc' };
              const sorted = sortAssignments(section.items, sortState.col, sortState.dir);
              const isOpen = openSections.has(section.id) || (openSections.size === 0 && index === 0);

              return (
                <div key={section.id} className={`accordion${isOpen ? ' open' : ''}`}>
                  <div className="accordion-header" onClick={() => toggleSection(section.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && toggleSection(section.id)}>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <h4>{section.title}</h4>
                      <span className="accordion-count">({sorted.length})</span>
                    </div>
                    <svg className="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                  <div className="accordion-body">
                    <table className="assignment-table">
                      <thead>
                        <tr>
                          {COLUMNS.map(({ key, label, cls }) => (
                            <th key={key} className={`${cls} sortable`} onClick={() => handleSort(section.id, key)} aria-sort={sortState.col === key ? (sortState.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                              {label}{sortState.col === key ? (sortState.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sorted.map((a) => (
                          <tr key={a.id}>
                            <td className="col-name" title={a.name ?? ''}>{a.name ?? 'Assignment'}</td>
                            <td className={`col-due${!a.due_at ? ' no-date' : ''}`} title={formatCST(a.due_at)}>{formatCST(a.due_at)}</td>
                            <td className="col-created">{formatCST(a.created_at)}</td>
                            <td className="col-updated">{formatCST(a.updated_at)}</td>
                            <td className="col-action">
                              <button className="view-btn" type="button" onClick={() => onViewAssignment(courseId, a.id)}>View</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
