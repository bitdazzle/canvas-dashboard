'use client';

import { useEffect, useState } from 'react';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import WeekBuckets from '@/components/WeekBuckets';
import CoursesTable from '@/components/CoursesTable';
import CourseModal from '@/components/CourseModal';
import AssignmentModal from '@/components/AssignmentModal';
import { useDashboard } from '@/hooks/use-dashboard';
import type { CourseLookup } from '@/types/canvas';

function getCourseDisplay(courseId: number, lookup: Record<number, CourseLookup>): string {
  const course = lookup[courseId];
  if (!course) return `Course ${courseId}`;
  if (course.course_code) return `${course.course_code} — ${course.cleanedName}`;
  return course.cleanedName || course.name || `Course ${courseId}`;
}

export default function DashboardPage() {
  const { state, fetchCourses, fetchAssignments } = useDashboard();

  const [activeCourseId, setActiveCourseId] = useState<number | null>(null);
  const [activeAssignment, setActiveAssignment] = useState<{ courseId: number; assignmentId: number } | null>(null);

  useEffect(() => {
    fetchCourses();
    fetchAssignments();
  }, [fetchCourses, fetchAssignments]);

  function handleViewAssignment(courseId: number, assignmentId: number) {
    setActiveAssignment({ courseId, assignmentId });
  }

  function handleOpenCourse(courseId: number) {
    setActiveCourseId(courseId);
  }

  const courseTitle = activeCourseId ? getCourseDisplay(activeCourseId, state.courseLookup) : '';
  const assignmentCourseDisplay = activeAssignment
    ? getCourseDisplay(activeAssignment.courseId, state.courseLookup)
    : '';

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="url(#paint0_linear_logo)" />
              <path d="M8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12Z" fill="white" />
              <defs>
                <linearGradient id="paint0_linear_logo" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#3B82F6" />
                  <stop offset="1" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
            </svg>
            <h1>Student Hub</h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <ThemeSwitcher />
            <div className="avatar" aria-hidden="true">S</div>
          </div>
        </div>
      </header>

      <main className="main-content">
        <section className="dashboard-intro">
          <p className="intro-eyebrow">Student Hub</p>
          <h2 className="intro-title">Assignments Dashboard</h2>
        </section>

        <section className="dashboard-section">
          {state.isLoadingAssignments ? (
            <div className="week-grid">
              <div className="skeleton-card" />
              <div className="skeleton-card" />
            </div>
          ) : (
            <WeekBuckets
              assignments={state.assignments}
              courseLookup={state.courseLookup}
              onViewAssignment={handleViewAssignment}
            />
          )}
        </section>

        <section className="dashboard-section courses-summary">
          <div className="section-header section-header-spread">
            <div>
              <h2>Courses</h2>
              <p className="section-subtitle">All active courses with assigned and pending counts.</p>
            </div>
            <span className="badge">
              {state.isLoadingCourses ? '...' : `${state.courses.length} courses`}
            </span>
          </div>
          <div className="table-wrap">
            {state.isLoadingCourses ? (
              <div className="skeleton-item" style={{ height: 120 }} />
            ) : (
              <CoursesTable
                courses={state.courses}
                courseLookup={state.courseLookup}
                onCourseClick={handleOpenCourse}
              />
            )}
          </div>
        </section>
      </main>

      {activeCourseId !== null && (
        <CourseModal
          courseId={activeCourseId}
          courseTitle={courseTitle}
          onClose={() => setActiveCourseId(null)}
          onViewAssignment={(cId, aId) => {
            setActiveCourseId(null);
            handleViewAssignment(cId, aId);
          }}
        />
      )}

      {activeAssignment !== null && (
        <AssignmentModal
          courseId={activeAssignment.courseId}
          assignmentId={activeAssignment.assignmentId}
          courseDisplay={assignmentCourseDisplay}
          onClose={() => setActiveAssignment(null)}
        />
      )}
    </>
  );
}
