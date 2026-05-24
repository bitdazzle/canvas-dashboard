export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { getCourses, getAssignmentsForCourse, formatCoursesResponse, CanvasApiError } from '@/lib/canvas-client';

export async function GET() {
  try {
    const activeCourses = await getCourses();
    const assignmentsArrays = await Promise.all(activeCourses.map((c) => getAssignmentsForCourse(c.id)));
    const data = formatCoursesResponse(activeCourses, assignmentsArrays);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof CanvasApiError) {
      const status = error.status >= 500 ? 502 : error.status;
      return NextResponse.json({ success: false, error: error.message }, { status });
    }
    return NextResponse.json({ success: false, error: 'Failed to fetch courses from Canvas' }, { status: 500 });
  }
}
