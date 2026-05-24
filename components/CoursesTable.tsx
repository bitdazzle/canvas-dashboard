'use client';

import { useState } from 'react';
import type { Course, CourseLookup } from '@/types/canvas';

type SortCol = 'course' | 'teacher' | 'term' | 'assigned' | 'pending';
type SortDir = 'asc' | 'desc';

interface CoursesTableProps {
  courses: Course[];
  courseLookup: Record<number, CourseLookup>;
  onCourseClick: (courseId: number) => void;
}

const COLUMNS: { key: SortCol; label: string }[] = [
  { key: 'course', label: 'Course' },
  { key: 'teacher', label: 'Teacher' },
  { key: 'term', label: 'Quarter' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'pending', label: 'Pending' },
];

function getCourseDisplay(course: Course, lookup: CourseLookup | undefined): string {
  if (!lookup) return course.name ?? `Course ${course.id}`;
  if (lookup.course_code) return `${lookup.course_code} — ${lookup.cleanedName}`;
  return lookup.cleanedName || lookup.name || `Course ${course.id}`;
}

function sortCourses(
  courses: Course[],
  lookup: Record<number, CourseLookup>,
  col: SortCol,
  dir: SortDir,
): Course[] {
  const d = dir === 'asc' ? 1 : -1;
  return [...courses].sort((a, b) => {
    const aL = lookup[a.id];
    const bL = lookup[b.id];
    if (col === 'course') return getCourseDisplay(a, aL).localeCompare(getCourseDisplay(b, bL)) * d;
    if (col === 'teacher') return (aL?.teacher ?? 'N/A').localeCompare(bL?.teacher ?? 'N/A') * d;
    if (col === 'term') return (aL?.term ?? '').localeCompare(bL?.term ?? '') * d;
    if (col === 'assigned') return ((aL?.stats.total ?? 0) - (bL?.stats.total ?? 0)) * d;
    if (col === 'pending') return ((aL?.stats.pending ?? 0) - (bL?.stats.pending ?? 0)) * d;
    return 0;
  });
}

export default function CoursesTable({ courses, courseLookup, onCourseClick }: CoursesTableProps) {
  const [sortCol, setSortCol] = useState<SortCol>('course');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  function handleSort(col: SortCol) {
    if (sortCol === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  }

  const sorted = sortCourses(courses, courseLookup, sortCol, sortDir);

  if (courses.length === 0) {
    return (
      <table className="courses-table">
        <tbody>
          <tr>
            <td colSpan={5} className="table-empty">No active courses.</td>
          </tr>
        </tbody>
      </table>
    );
  }

  return (
    <table className="courses-table">
      <thead>
        <tr>
          {COLUMNS.map(({ key, label }) => (
            <th
              key={key}
              onClick={() => handleSort(key)}
              aria-sort={sortCol === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
              style={{ cursor: 'pointer' }}
            >
              {label}
              {sortCol === key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((course) => {
          const lookup = courseLookup[course.id];
          const pending = lookup?.stats.pending ?? 0;
          return (
            <tr
              key={course.id}
              className="course-row"
              onClick={() => onCourseClick(course.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onCourseClick(course.id)}
              aria-label={`Open ${getCourseDisplay(course, lookup)}`}
            >
              <td className="course-cell">{getCourseDisplay(course, lookup)}</td>
              <td>{lookup?.teacher ?? 'N/A'}</td>
              <td>{lookup?.term ?? 'Current Term'}</td>
              <td>{lookup?.stats.total ?? 0}</td>
              <td className={pending > 0 ? 'pending-danger' : 'pending-ok'}>{pending}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
