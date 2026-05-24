export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { getCourses, getAssignmentsForCourse, CanvasApiError } from '@/lib/canvas-client';
import { filterRecentAssignments } from '@/lib/utils';

export async function GET() {
  try {
    const activeCourses = await getCourses();
    const assignmentsArrays = await Promise.all(activeCourses.map((c) => getAssignmentsForCourse(c.id)));

    const allAssignments = assignmentsArrays.flatMap((courseAssignments, index) => {
      const courseId = activeCourses[index].id;
      return filterRecentAssignments(courseAssignments).map((a) => ({
        id: a.id,
        name: a.name,
        workflow_state: a.workflow_state ?? 'published',
        course_id: courseId,
        assignment_group_name: a.assignment_group_name,
        created_at: a.created_at,
        updated_at: a.updated_at,
        due_at: a.due_at,
        html_url: a.html_url,
        points_possible: a.points_possible,
        status: a.status ?? 'done',
      }));
    });

    return NextResponse.json({ success: true, data: allAssignments });
  } catch (error) {
    if (error instanceof CanvasApiError) {
      const status = error.status >= 500 ? 502 : error.status;
      return NextResponse.json({ success: false, error: error.message }, { status });
    }
    return NextResponse.json({ success: false, error: 'Failed to fetch assignments from Canvas' }, { status: 500 });
  }
}
