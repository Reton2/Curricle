export interface LabelMeta {
  label: string;
  description?: string;
  accent?: string;
  order?: number;
  priority?: number;
}

export interface Taxonomies {
  tracks: Record<string, LabelMeta>;
  plans: Record<string, LabelMeta>;
  levels: Record<string, LabelMeta>;
  resource_kinds: Record<string, LabelMeta>;
  exercise_types: Record<string, LabelMeta>;
}

export interface Program {
  id: string;
  title: string;
  description: string;
  version: string;
  updated: string;
  weekly_hour_target: number;
  taxonomies: Taxonomies;
  pacing_profiles: Record<string, Record<string, unknown>>;
  dependency_order: string[];
}

export interface ResourceEntry {
  kind: string;
  priority_tier?: number;
  institution?: string;
  title: string;
  authors: string[];
  edition: string;
  isbn?: string;
  access: string;
  url: string | null;
}

export interface ResourceRef {
  resource_id: string;
  sections?: string;
  focus?: string;
  optional?: boolean;
}

export interface Video {
  title: string;
  source: string;
  optional?: boolean;
}

export interface Exercise {
  type: string;
  ref: string;
}

export interface Lesson {
  id: string;
  title: string;
  estimated_hours?: number;
  readings: ResourceRef[];
  optional_open_courses: ResourceRef[];
  videos: Video[];
  exercises: Exercise[];
  checkpoint: string;
}

export interface Week {
  week: number;
  theme: string;
  estimated_hours: number;
  lessons: Lesson[];
}

export interface Capstone {
  title: string;
  deliverable: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  track: string;
  tier: number;
  plan: string;
  level: string;
  duration_weeks: number;
  weekly_hours: number;
  total_hours: number;
  prerequisites: string[];
  prerequisite_skills: string[];
  motivation: string;
  aims: string[];
  learning_outcomes: string[];
  primary_resources: ResourceRef[];
  supplementary_resources: ResourceRef[];
  optional_open_courses: ResourceRef[];
  weeks: Week[];
  capstone: Capstone;
}

export interface ResourceUsage {
  course_id: string;
  course_slug: string;
  course_title: string;
}

export interface IndexedResource {
  id: string;
  resource: ResourceEntry;
  priority: number;
  used_by: ResourceUsage[];
}
