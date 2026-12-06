import { renderOverview } from "./overview.js";
import { renderStudents } from "./students.js";
import { renderCoordinators } from "./coordinators.js";
import { renderMyThesis } from "./my-thesis.js";
import { renderChat } from "./chat.js";
import { renderSchedule } from "./schedule.js";

export const PAGES = Object.freeze({
  overview: renderOverview,
  students: renderStudents,
  coordinators: renderCoordinators,
  "my-thesis": renderMyThesis,
  chat: renderChat,
  schedule: renderSchedule,
});
