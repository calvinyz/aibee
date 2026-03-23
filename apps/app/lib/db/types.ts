import type {
  AppClass,
  NewAppClass,
  ClassMember,
  NewClassMember,
  ClassTutorial,
  NewClassTutorial,
  Tutorial,
  NewTutorial,
  ClassPost,
  NewClassPost,
  Submission,
  NewSubmission,
} from '@/lib/db/schema';

// Re-export database types for convenience
export type {
  AppClass,
  NewAppClass,
  ClassMember,
  NewClassMember,
  ClassTutorial,
  NewClassTutorial,
  Tutorial,
  NewTutorial,
  ClassPost,
  NewClassPost,
  Submission,
  NewSubmission,
};

// Extended types for UI components
export interface ClassWithMembers extends AppClass {
  members: (ClassMember & { user: { id: string; email: string; name: string | null } })[];
  memberCount: number;
  tutorialCount: number;
}

export interface ClassData {
  class: AppClass;
  tutorials: Tutorial[];
  posts: (ClassPost & { author: { id: string; name: string | null; email: string } })[];
  members: (ClassMember & { user: { id: string; email: string; name: string | null } })[];
}

export interface TutorialData {
  tutorial: Tutorial;
  materials?: Material[];
}

export interface Material {
  id: string;
  tutorialId: string;
  title: string;
  type: 'video' | 'image' | 'web_link';
  url: string | null;
  content: string | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassJoinResult {
  success: boolean;
  class: AppClass;
  duplicatedProjects: number;
  createdSubmissions: number;
}

export interface StudentClasses {
  classes: AppClass[];
  loading: boolean;
  error: string | null;
}

export interface TeacherClasses {
  classes: ClassWithMembers[];
  loading: boolean;
  error: string | null;
}