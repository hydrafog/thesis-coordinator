export const NAVIGATION = Object.freeze({
  coordinator: Object.freeze([
    Object.freeze({
      key: "overview",
      label: "Overview",
      icon: "i-home-4-line",
    }),
    Object.freeze({
      key: "students",
      label: "Students",
      icon: "i-users-line",
    }),
    Object.freeze({
      key: "review",
      label: "Review",
      icon: "i-check-circle-line",
    }),
    Object.freeze({
      key: "chat",
      label: "Messages",
      icon: "i-chat-1-line",
    }),
    Object.freeze({
      key: "schedule",
      label: "Schedule",
      icon: "i-calendar-line",
    }),
    Object.freeze({
      key: "gradebook",
      label: "Gradebook",
      icon: "i-clipboard-line",
    }),
  ]),
  student: Object.freeze([
    Object.freeze({
      key: "overview",
      label: "Overview",
      icon: "i-home-4-line",
    }),
    Object.freeze({
      key: "my-thesis",
      label: "My thesis",
      icon: "i-document-2-line",
    }),
    Object.freeze({
      key: "coordinators",
      label: "Coordinators",
      icon: "i-users-line",
    }),
    Object.freeze({
      key: "chat",
      label: "Messages",
      icon: "i-chat-1-line",
    }),
    Object.freeze({
      key: "schedule",
      label: "Defense",
      icon: "i-award-line",
    }),
    Object.freeze({
      key: "gradebook",
      label: "Results",
      icon: "i-clipboard-line",
    }),
  ]),
});

export const EXTRA_PAGES = Object.freeze(["settings"]);
export const DEFAULT_PAGE = "overview";
