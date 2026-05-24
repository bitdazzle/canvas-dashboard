'use client';

import { useState, useCallback } from 'react';
import type { Course, Assignment, CourseLookup, ApiResponse } from '@/types/canvas';
import { normalizeStatus, getDueBucketLabel, cleanCourseName } from '@/lib/utils';

export interface DashboardState {
  courses: Course[];
  assignments: Assignment[];
  courseLookup: Record<number, CourseLookup>;
  isLoadingCourses: boolean;
  isLoadingAssignments: boolean;
}

export function useDashboard() {
  const [state, setState] = useState<DashboardState>({
    courses: [],
    assignments: [],
    courseLookup: {},
    isLoadingCourses: true,
    isLoadingAssignments: true,
  });

  const fetchCourses = useCallback(async () => {
    try {
      const response = await fetch('/api/courses');
      const result: ApiResponse<Course[]> = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        setState((prev) => ({ ...prev, courses: [], courseLookup: {}, isLoadingCourses: false }));
        return;
      }

      const visibleCourses = result.data.filter((c) => c.teacher);
      const lookup: Record<number, CourseLookup> = {};
      for (const course of visibleCourses) {
        const cleanedName = cleanCourseName(course.name ?? '');
        lookup[course.id] = {
          id: course.id,
          name: course.name ?? '',
          cleanedName,
          course_code: course.course_code ?? '',
          teacher: course.teacher ?? 'N/A',
          term: course.term?.name ?? 'Current Term',
          stats: course.stats ?? { total: 0, pending: 0 },
        };
      }

      setState((prev) => ({ ...prev, courses: visibleCourses, courseLookup: lookup, isLoadingCourses: false }));
    } catch {
      setState((prev) => ({ ...prev, courses: [], courseLookup: {}, isLoadingCourses: false }));
    }
  }, []);

  const fetchAssignments = useCallback(async () => {
    try {
      const response = await fetch('/api/assignments/all');
      const result: ApiResponse<Assignment[]> = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        setState((prev) => ({ ...prev, assignments: [], isLoadingAssignments: false }));
        return;
      }

      const assignments = result.data
        .filter((a) => (a.assignment_group_name ?? '').toLowerCase() !== 'imported assignments')
        .map((a) => ({
          ...a,
          statusLabel: normalizeStatus(a),
          dueBucket: getDueBucketLabel(a.due_at),
        }));

      const statsByCourse: Record<number, { total: number; pending: number }> = {};
      for (const a of assignments) {
        if (!statsByCourse[a.course_id]) statsByCourse[a.course_id] = { total: 0, pending: 0 };
        statsByCourse[a.course_id].total += 1;
        if (a.statusLabel === 'pending') statsByCourse[a.course_id].pending += 1;
      }

      setState((prev) => {
        const updatedLookup = { ...prev.courseLookup };
        for (const [courseId, stats] of Object.entries(statsByCourse)) {
          if (updatedLookup[Number(courseId)]) {
            updatedLookup[Number(courseId)] = { ...updatedLookup[Number(courseId)], stats };
          }
        }
        return { ...prev, assignments, courseLookup: updatedLookup, isLoadingAssignments: false };
      });
    } catch {
      setState((prev) => ({ ...prev, assignments: [], isLoadingAssignments: false }));
    }
  }, []);

  return { state, fetchCourses, fetchAssignments };
}
