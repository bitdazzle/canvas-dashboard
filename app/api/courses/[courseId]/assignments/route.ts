export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { getAssignmentsForCourse, CanvasApiError } from '@/lib/canvas-client';

interface RouteParams {
  params: Promise<{ courseId: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { courseId } = await params;
  try {
    const assignments = await getAssignmentsForCourse(Number(courseId));
    const data = assignments.map((a) => ({
      id: a.id,
      name: a.name,
      workflow_state: a.workflow_state ?? 'published',
      assignment_group_name: a.assignment_group_name,
      created_at: a.created_at,
      updated_at: a.updated_at,
      due_at: a.due_at,
      points_possible: a.points_possible,
      html_url: a.html_url,
      course_id: a.course_id,
    }));
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof CanvasApiError) {
      const status = error.status >= 500 ? 502 : error.status;
      return NextResponse.json({ success: false, error: error.message }, { status });
    }
    return NextResponse.json({ success: false, error: `Failed to fetch assignments for course ${courseId}` }, { status: 500 });
  }
}
