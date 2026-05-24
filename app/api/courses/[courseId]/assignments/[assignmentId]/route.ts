export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { getAssignment, CanvasApiError } from '@/lib/canvas-client';

interface RouteParams {
  params: Promise<{ courseId: string; assignmentId: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { courseId, assignmentId } = await params;
  try {
    const data = await getAssignment(Number(courseId), Number(assignmentId));
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof CanvasApiError) {
      const status = error.status >= 500 ? 502 : error.status;
      return NextResponse.json({ success: false, error: error.message }, { status });
    }
    return NextResponse.json({ success: false, error: `Failed to fetch assignment ${assignmentId}` }, { status: 500 });
  }
}
