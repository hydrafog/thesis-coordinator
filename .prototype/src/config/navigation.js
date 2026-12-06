export const NAVIGATION = Object.freeze({
  coordinator: Object.freeze([
    Object.freeze({
      label: "",
      items: Object.freeze([
        Object.freeze({ key: "overview", label: "Home", icon: "i-home-4-line" }),
        Object.freeze({
          key: "students",
          label: "My Students",
          icon: "i-users-line",
        }),
        Object.freeze({
          key: "chat",
          label: "Messages",
          icon: "i-chat-1-line",
        }),
      ]),
    }),
    Object.freeze({
      label: "End of term",
      items: Object.freeze([
        Object.freeze({
          key: "schedule",
          label: "Defense",
          icon: "i-calendar-line",
        }),
      ]),
    }),
  ]),
  student: Object.freeze([
    Object.freeze({
      label: "",
      items: Object.freeze([
        Object.freeze({
          key: "my-thesis",
          label: "My Thesis",
          icon: "i-document-2-line",
        }),
        Object.freeze({
          key: "chat",
          label: "Messages",
          icon: "i-chat-1-line",
        }),
      ]),
    }),
    Object.freeze({
      label: "End of term",
      items: Object.freeze([
        Object.freeze({
          key: "schedule",
          label: "Defense & Grade",
          icon: "i-award-line",
        }),
      ]),
    }),
  ]),
});

export const EXTRA_PAGES = Object.freeze({
  coordinator: Object.freeze([]),
  student: Object.freeze(["coordinators"]),
});

export const DEFAULT_PAGES = Object.freeze({
  coordinator: "overview",
  student: "my-thesis",
});
