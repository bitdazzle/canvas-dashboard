'use client';

import { useState } from 'react';
import type { Assignment, DueBucket } from '@/types/canvas';
import { sortByDueDate, getWeekBuckets, formatDueText, statusClassName } from '@/lib/utils';

interface WeekBucketsProps {
  assignments: Assignment[];
  courseLookup: Record<number, { course_code: string; cleanedName: string; name: string }>;
  onViewAssignment: (courseId: number, assignmentId: number) => void;
}

function getCourseDisplay(
  courseId: number,
  lookup: Record<number, { course_code: string; cleanedName: string; name: string }>,
): string {
  const course = lookup[courseId];
  if (!course) return `Course ${courseId}`;
  if (course.course_code) return `${course.course_code} — ${course.cleanedName}`;
  return course.cleanedName || course.name || `Course ${courseId}`;
}

export default function WeekBuckets({ assignments, courseLookup, onViewAssignment }: WeekBucketsProps) {
  const [expandedWeek, setExpandedWeek] = useState<DueBucket>(null);

  const bucketMeta = getWeekBuckets();
  const bucketed = [...assignments].filter((a) => a.dueBucket).sort(sortByDueDate);

  if (bucketed.length === 0) {
    return (
      <div className="week-grid">
        <div className="empty-state">
          <h3>All Caught Up!</h3>
          <p>No assignments due this week or next week.</p>
        </div>
      </div>
    );
  }

  const gridClass = expandedWeek ? 'week-grid is-expanded' : 'week-grid';

  function toggleWeek(label: DueBucket) {
    setExpandedWeek((prev) => (prev === label ? null : label));
  }

  return (
    <div className={gridClass}>
      {bucketMeta.map((bucket) => {
        const bucketAssignments = bucketed.filter((a) => a.dueBucket === bucket.label);
        const isExpanded = expandedWeek === bucket.label;
        const isPreview = Boolean(expandedWeek && expandedWeek !== bucket.label);

        const classes = ['week-card', isExpanded ? 'is-expanded' : '', isPreview ? 'is-preview' : '']
          .filter(Boolean)
          .join(' ');

        return (
          <section key={bucket.label} className={classes}>
            <div className="week-card-header">
              <div>
                <h2>{bucket.label}</h2>
                <p>{bucket.ends}</p>
              </div>
              <div className="week-actions">
                <span className="badge">{bucketAssignments.length} due</span>
                <button
                  className="icon-toggle-btn"
                  type="button"
                  aria-label={isExpanded ? 'Collapse' : 'Expand'}
                  onClick={() => toggleWeek(bucket.label)}
                >
                  {isExpanded ? '⤡' : '⛶'}
                </button>
              </div>
            </div>

            {isPreview ? (
              <div className="week-preview">
                <p className="week-preview-label">Preview</p>
                <h3>{getCourseDisplay(bucketAssignments[0]?.course_id, courseLookup)}</h3>
                <p>
                  {bucketAssignments.length > 0
                    ? `${bucketAssignments.length} assignment${bucketAssignments.length === 1 ? '' : 's'} due`
                    : 'No assignments due'}
                </p>
              </div>
            ) : (
              <div className={`week-assignments${isExpanded ? ' scroll-expanded' : ''}`}>
                {bucketAssignments.length === 0 && (
                  <div className="empty-inline">No assignments due in this bucket.</div>
                )}
                {bucketAssignments.map((assignment) => (
                  <article key={assignment.id} className="assignment-card">
                    <div className="assignment-card-top">
                      <div>
                        <p className="assignment-course-label">
                          {getCourseDisplay(assignment.course_id, courseLookup)}
                        </p>
                        <h3>{assignment.name || 'Untitled Assignment'}</h3>
                        <p className="assignment-due-label">{formatDueText(assignment.due_at)}</p>
                      </div>
                      <span className={`status-pill ${statusClassName(assignment.statusLabel ?? 'pending')}`}>
                        {assignment.statusLabel ?? 'pending'}
                      </span>
                    </div>
                    <div className="assignment-card-actions">
                      <button
                        className="view-btn"
                        type="button"
                        onClick={() => onViewAssignment(assignment.course_id, assignment.id)}
                      >
                        View details
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
