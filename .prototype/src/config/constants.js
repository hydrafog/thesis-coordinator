export const BRAND_NAME = "Thesara";
export const STORAGE_KEY = "thesara-prototype.v4";

export const ROLES = Object.freeze({
  coordinator: "coordinator",
  student: "student",
});

export const TEXT_SIZE_PRESETS = Object.freeze(["100", "115", "130"]);
export const DEFAULT_TEXT_SIZE = "100";

export const ZOOM_PRESETS = Object.freeze(["100", "110", "120"]);
export const DEFAULT_ZOOM = "100";

export const THEME_MODES = Object.freeze(["light", "dark"]);
export const DEFAULT_THEME = "light";

export const OPEN_PROPOSAL_STATUSES = Object.freeze([
  "submitted",
  "changes-requested",
]);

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
export const UPLOAD_MAX_MB = Math.round(LIMITS.uploadBytes / (1024 * 1024));
const EXT_LABEL = UPLOAD_EXTENSIONS.map((ext) => ext.toUpperCase()).join(" or ");
export const UPLOAD_POLICY_LABEL = `${EXT_LABEL} up to ${UPLOAD_MAX_MB} MB`;
export const UPLOAD_ERROR_MESSAGE = `Only ${EXT_LABEL} files up to ${UPLOAD_MAX_MB} MB are allowed.`;

export const COORDINATOR_NAME = "Dr. Martha Jones";
export const STUDENT_NAME = "Clara Oswald";
export const STUDENT_GROUP = "Group 341C1";
export const COMMITTEE_MEMBERS = Object.freeze([
  "Dr. Martha Jones",
  "Prof. Alan Turing",
  "Dr. Sarah Jane",
]);
export const COMMITTEE_SIZE = COMMITTEE_MEMBERS.length;
export const CANDIDATE_STUDENTS = Object.freeze([
  "Liam Vance",
  "Hana Tanaka",
  "Mateo Silva",
  STUDENT_NAME,
]);

export const PAGE_TITLES = Object.freeze({
  coordinator: Object.freeze({
    overview: "Home",
    students: "My Students",
    chat: "Messages",
    schedule: "Defense",
  }),
  student: Object.freeze({
    "my-thesis": "My Thesis",
    coordinators: "Find an Advisor",
    chat: "Messages",
    schedule: "Defense & Grade",
  }),
});

export function pageTitleFor(role, page) {
  return PAGE_TITLES[role]?.[page] ?? BRAND_NAME;
}
