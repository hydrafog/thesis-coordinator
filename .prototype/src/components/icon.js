export function icon(id, decorative = false, extraClass = "") {
  const hidden = decorative ? ' aria-hidden="true"' : "";
  const cls = extraClass ? `icon ${extraClass}` : "icon";
  return `<svg class="${cls}"${hidden} focusable="false"><use href="#${id}"></use></svg>`;
}

export function fileIcon(filename = "") {
  const lower = String(filename).toLowerCase();
  if (lower.endsWith(".pdf")) {
    return icon("i-pdf-fill", true, "icon--pdf");
  }
  if (lower.endsWith(".zip")) {
    return icon("i-file-zip-fill", true, "icon--zip");
  }
  return icon("i-file-fill", true, "icon--doc");
}
