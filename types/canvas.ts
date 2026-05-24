export interface Term {
  id: number;
  name: string;
  start_at: string | null;
  end_at: string | null;
}

export interface Teacher {
  id: number;
  display_name: string;
  avatar_image_url: string | null;
}

export interface CourseStats {
  total: number;
  pending: number;
}

export interface Course {
  id: number;
  name: string;
  course_code: string;
  term: Term | null;
  teacher: string | null;
  start_at: string | null;
  end_at: string | null;
  stats: CourseStats;
}

export interface CourseLookup {
  id: number;
  name: string;
  cleanedName: string;
  course_code: string;
  teacher: string;
  term: string;
  stats: CourseStats;
}

export type AssignmentStatus = 'submitted' | 'missing' | 'late' | 'pending' | 'done' | string;
export type DueBucket = 'This Week' | 'Next Week' | null;

export interface Assignment {
  id: number;
  name: string;
  workflow_state: string;
  course_id: number;
  assignment_group_name: string | null;
  created_at: string | null;
  updated_at: string | null;
  due_at: string | null;
  html_url: string | null;
  points_possible: number | null;
  status: AssignmentStatus;
  statusLabel?: AssignmentStatus;
  dueBucket?: DueBucket;
  description?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}
