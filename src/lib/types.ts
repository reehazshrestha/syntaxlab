export type UserRole = "student" | "admin";

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  xp: number;
  streak: number;
  last_active: string | null;
  created_at: string;
};

export type Track = {
  id: string;
  name: string;
  language: string;
  status: "active" | "coming_soon";
  blurb: string;
  sort: number;
};

export type ChallengeTest = {
  args: unknown[];
  expected: unknown;
};

export type Challenge = {
  prompt: string;
  /** Empty for a plain program: tests compare exact stdout, including newlines. */
  function_name: string;
  starter_code: string;
  examples: ChallengeTest[];
  tests: ChallengeTest[];
  /** Optional raw assert-style tests, used by the grading harness when present. */
  test_code?: string;
};

export type Lesson = {
  id: string;
  track_id: string;
  slug: string;
  title: string;
  summary: string;
  doc_markdown: string;
  video_url: string | null;
  video_start_sec: number | null;
  video_end_sec: number | null;
  video_segments?: { title: string; start_sec: number; end_sec: number }[];
  challenge: Challenge;
  xp_reward: number;
  sort: number;
  published: boolean;
};

export type QuizQuestion = {
  question: string;
  options: string[];
};

export type LessonProgress = {
  user_id: string;
  lesson_id: string;
  quiz_score: number;
  quiz_passed: boolean;
  solved: boolean;
  used_ai_hint: boolean;
  xp_awarded?: number | null;
  code: string | null;
  completed_at: string | null;
  updated_at: string;
};

export type ClassmateSolution = {
  username: string;
  full_name: string;
  code: string;
  solved_at: string;
  used_ai_hint?: boolean;
};
