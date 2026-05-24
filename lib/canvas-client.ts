import type { Course, Assignment, Teacher, Term } from '@/types/canvas';

class CanvasApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function getCanvasDomain(): string {
  return process.env.CANVAS_DOMAIN ?? 'canvas.instructure.com';
}

function getCanvasToken(): string {
  const token = process.env.CANVAS_API_TOKEN;
  if (!token) throw new CanvasApiError(500, 'CANVAS_API_TOKEN is not configured');
  return token;
}

function buildCanvasUrl(pathname: string, params: Record<string, string | string[] | number | boolean | undefined> = {}): URL {
  const url = new URL(`https://${getCanvasDomain()}/api/v1${pathname}`);
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      value.forEach((item) => url.searchParams.append(key, item));
    } else {
      url.searchParams.append(key, String(value));
    }
  }
  return url;
}

async function canvasGet<T>(pathname: string, params?: Record<string, string | string[] | number | boolean | undefined>): Promise<T> {
  const response = await fetch(buildCanvasUrl(pathname, params), {
    headers: { Authorization: `Bearer ${getCanvasToken()}` },
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    let message = `Canvas request failed (${response.status})`;
    try {
      const body = await response.json() as { errors?: Array<{ message: string }> };
      if (body?.errors?.[0]?.message) message = body.errors[0].message;
    } catch {
      // ignore body parse errors
    }
    throw new CanvasApiError(response.status, message);
  }

  return response.json() as Promise<T>;
}

interface RawCourse {
  id: number;
  name: string;
  course_code: string;
  access_restricted_by_date?: boolean;
  term: Term | null;
  teachers: Teacher[] | null;
  start_at: string | null;
  end_at: string | null;
}

interface RawAssignmentGroup {
  name: string;
  assignments?: RawAssignment[];
}

interface RawAssignment {
  id: number;
  name: string;
  workflow_state: string;
  course_id: number;
  created_at: string | null;
  updated_at: string | null;
  due_at: string | null;
  html_url: string | null;
  points_possible: number | null;
  has_submitted_submissions?: boolean;
  submission?: { workflow_state: string };
}

export async function getCourses(): Promise<RawCourse[]> {
  const courses = await canvasGet<RawCourse[]>('/users/self/courses', {
    enrollment_state: 'active',
    'include[]': ['term', 'total_scores', 'teachers'],
  });
  return courses.filter((c) => c.name && !c.access_restricted_by_date);
}

export async function getAssignmentsForCourse(courseId: number): Promise<Assignment[]> {
  try {
    const groups = await canvasGet<RawAssignmentGroup[]>(`/courses/${courseId}/assignment_groups`, {
      'exclude_assignment_submission_types[]': 'wiki_page',
      'exclude_response_fields[]': ['description', 'rubric'],
      'include[]': ['assignments', 'discussion_topic', 'checkpoints', 'assessment_requests'],
      override_assignment_dates: true,
      per_page: 50,
    });

    const assignments: Assignment[] = [];
    for (const group of groups) {
      if (!Array.isArray(group.assignments)) continue;
      for (const a of group.assignments) {
        assignments.push({ ...a, assignment_group_name: group.name, status: a.submission?.workflow_state ?? 'done' });
      }
    }
    return assignments;
  } catch (error) {
    if (error instanceof CanvasApiError && (error.status === 401 || error.status === 403)) throw error;
    return [];
  }
}

export async function getAssignment(courseId: number, assignmentId: number): Promise<Assignment> {
  return canvasGet<Assignment>(`/courses/${courseId}/assignments/${assignmentId}`);
}

export function formatCoursesResponse(
  activeCourses: RawCourse[],
  assignmentsArrays: Assignment[][],
): Course[] {
  return activeCourses.map((course, index) => {
    const courseAssignments = assignmentsArrays[index] ?? [];
    let pendingCount = 0;

    for (const a of courseAssignments) {
      const isDone =
        (a as RawAssignment & { has_submitted_submissions?: boolean }).has_submitted_submissions ||
        a.status === 'submitted' ||
        a.status === 'graded';
      if (!isDone) pendingCount++;
    }

    return {
      id: course.id,
      name: course.name,
      course_code: course.course_code,
      term: course.term,
      teacher: course.teachers?.[0]?.display_name ?? null,
      start_at: course.start_at,
      end_at: course.end_at,
      stats: { total: courseAssignments.length, pending: pendingCount },
    };
  });
}

export { CanvasApiError };
