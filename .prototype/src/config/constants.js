export const BRAND_NAME = "Thesara";
export const STORAGE_KEY = "thesara-prototype.v3";

export const ROLES = Object.freeze({
  coordinator: "coordinator",
  student: "student",
});

export const ZOOM_PRESETS = Object.freeze(["100", "110", "125"]);
export const DEFAULT_ZOOM = "100";

export const THEME_MODES = Object.freeze(["light", "dark"]);
export const DEFAULT_THEME = "light";

export const LIMITS = Object.freeze({
  uploadBytes: 52428800,
  topicTitle: 120,
  topicObjectives: 550,
  topicTechnologies: 170,
  topicDescription: 700,
  milestoneName: 100,
  reviewComment: 800,
  message: 2000,
  displayName: 60,
  gradeMin: 1,
  gradeMax: 10,
});

export const UPLOAD_EXTENSIONS = Object.freeze(["pdf", "zip"]);

export const COORDINATOR_NAME = "Dr. Martha Jones";
export const STUDENT_NAME = "Clara Oswald";
export const STUDENT_GROUP = "Group 341C1";
export const COMMITTEE_MEMBERS = Object.freeze([
  "Dr. Martha Jones",
  "Prof. Alan Turing",
  "Dr. Sarah Jane",
]);
export const CANDIDATE_STUDENTS = Object.freeze([
  "Liam Vance",
  "Hana Tanaka",
  "Mateo Silva",
  STUDENT_NAME,
]);

export const PAGE_TITLES = Object.freeze({
  overview: "Overview",
  settings: "Settings",
  students: "Students & proposals",
  chat: "Messages",
  review: "Chapter review",
  schedule: "Defense & schedule",
  gradebook: "Gradebook",
  coordinators: "Coordinators",
  "my-thesis": "My thesis",
});

export const SEARCHABLE_PAGES = Object.freeze([
  "students",
  "coordinators",
  "schedule",
]);
