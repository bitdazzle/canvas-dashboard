'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Assignment, ApiResponse } from '@/types/canvas';
import { formatCST } from '@/lib/utils';

interface AssignmentModalProps {
  courseId: number | null;
  assignmentId: number | null;
  courseDisplay: string;
  onClose: () => void;
}

export default function AssignmentModal({ courseId, assignmentId, courseDisplay, onClose }: AssignmentModalProps) {
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAssignment = useCallback(async (cId: number, aId: number) => {
    setLoading(true);
    setError(null);
    setAssignment(null);
    try {
      const response = await fetch(`/api/courses/${cId}/assignments/${aId}`);
      const result: ApiResponse<Assignment> = await response.json();
      if (result.success && result.data) {
        setAssignment(result.data);
      } else {
        setError('Failed to load assignment details.');
      }
    } catch {
      setError('Failed to load assignment details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (courseId !== null && assignmentId !== null) {
      fetchAssignment(courseId, assignmentId);
    }
  }, [courseId, assignmentId, fetchAssignment]);

  if (courseId === null || assignmentId === null) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Assignment Details"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-content" style={{ maxWidth: 800 }}>
        <div className="modal-header">
          <h2 id="assignment-modal-title">{assignment?.name ?? 'Assignment Details'}</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close modal" type="button">&times;</button>
        </div>
        <div className="modal-body">
          {loading && <div className="skeleton-item" />}
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}
          {!loading && !error && assignment && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                <div>
                  <p className="text-secondary" style={{ marginBottom: '0.5rem' }}>{courseDisplay}</p>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span className="badge">{assignment.assignment_group_name ?? 'Assignment'}</span>
                    <span className="badge">{assignment.points_possible ?? 0} Points</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
                    {assignment.due_at ? `Due: ${formatCST(assignment.due_at)}` : 'No Due Date'}
                  </p>
                  <p className="text-sm">Status: {assignment.workflow_state ?? 'published'}</p>
                </div>
              </div>

              <div
                className="description-box"
                style={{ padding: '1rem', background: 'var(--surface-bg)', borderRadius: 8, border: '1px solid var(--border-color)', lineHeight: 1.6, maxHeight: 400, overflowY: 'auto' }}
                dangerouslySetInnerHTML={{ __html: assignment.description ?? '<p class="text-secondary">No description provided.</p>' }}
              />

              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
                <a
                  href={assignment.html_url ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="view-btn"
                  style={{ padding: '0.75rem 1.5rem', display: 'inline-block' }}
                >
                  Open in Canvas
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
