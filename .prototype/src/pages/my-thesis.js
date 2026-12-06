import { STUDENT_NAME, UPLOAD_POLICY_LABEL } from "../config/constants.js";
import { esc } from "../core/html.js";
import { formatShortDate, plural } from "../core/format.js";
import {
  activeTopicOf,
  filesOf,
  milestonesOf,
  reviewsOf,
} from "../core/selectors.js";
import { badge } from "../components/badge.js";
import { button } from "../components/button.js";
import { emptyState } from "../components/empty-state.js";
import { fileIcon, icon } from "../components/icon.js";
import { brailleBar } from "../components/progress.js";
import { sectionHeading } from "../components/section-heading.js";

function resourceRow(file) {
  const uploading = file.status === "uploading";
  const controls = uploading
    ? button({
        label: "Cancel",
        action: "cancel-upload",
        id: file.id,
        size: "btn--sm",
        icon: icon("i-close-line", true),
      })
    : button({
        label: "Download",
        action: "download-file",
        id: file.id,
        size: "btn--sm",
        icon: icon("i-download-2-line", true),
      });
  const bar = uploading
    ? brailleBar({
        label: `Uploading ${file.name}`,
        value: file.progress,
        max: 100,
      })
    : "";
  return `<div class="resource-row">
  <div class="resource-row__top">
    <div class="resource-row__info">
      ${fileIcon(file.name)}
      <span class="resource-row__name" title="${esc(file.name)}">${esc(file.name)}</span>
    </div>
    <div class="resource-row__meta">
      <div class="meta-pills">
        <span class="meta-pill">${esc(file.version)}</span>
        <span class="meta-pill">${esc(file.size)}</span>
        <span class="meta-pill">${esc(file.date)}</span>
      </div>
      ${controls}
    </div>
  </div>
  ${bar}
</div>`;
}

export function renderMyThesis({ state }) {
  const topic = activeTopicOf(state, STUDENT_NAME);
  if (!topic) {
    return `<section class="card">${emptyState({
      title: "Start your thesis",
      text: "Find an advisor with open spots and send your topic proposal.",
      action: button({
        label: "Find an advisor",
        action: "go",
        id: "coordinators",
        href: "#coordinators",
        variant: "btn--primary",
      }),
    })}</section>`;
  }

  const milestones = milestonesOf(state, STUDENT_NAME);
  const done = milestones.filter((item) => item.done).length;
  const pct =
    milestones.length > 0 ? Math.round((done / milestones.length) * 100) : 0;
  const files = filesOf(state, STUDENT_NAME);
  const reviews = reviewsOf(state, STUDENT_NAME);
  const chapters = state.chapters ?? [];

  const revisionBanner =
    topic.status === "changes-requested"
      ? `<div class="banner">
  <div class="stack" style="gap: 8px; flex: 1;">
    <strong>Your advisor requested revisions</strong>
    <p class="muted-block">${esc(topic.editNote || "Review your topic details and resubmit an updated proposal.")}</p>
    <div>${button({ label: "Revise proposal", action: "revise", id: topic.id, variant: "btn--primary" })}</div>
  </div>
</div>`
      : "";

  const branches = milestones.length
    ? `<ul class="tree-list">${milestones
        .map((item) => {
          const inputId = `ms-upload-${item.id}`;
          return `<li class="tree-branch">
  <div class="split">
    <button class="tree-check" style="flex: 1; min-width: 0;" type="button" data-action="toggle-milestone" data-id="${esc(item.id)}" aria-pressed="${item.done}">
      <span class="tree-check__left">
        <span class="tree-check__box" aria-hidden="true">${item.done ? icon("i-checkbox-fill", true) : ""}</span>
        <span class="tree-check__label">${esc(item.name)}${item.version ? ` <span class="mono muted">(${esc(item.version)})</span>` : ""}</span>
      </span>
      <span class="mono muted">${esc(formatShortDate(item.due))}</span>
    </button>
    <label class="btn btn--ghost btn--sm file-picker" for="${esc(inputId)}">${icon("i-upload-line", true)}<span>Upload</span><input class="sr-only" id="${esc(inputId)}" type="file" accept=".pdf,.zip" data-change="upload-milestone" data-id="${esc(item.id)}"></label>
  </div>
</li>`;
        })
        .join("")}</ul>`
    : emptyState({
        title: "No milestones yet",
        text: "Your advisor will add milestones once supervision begins.",
      });

  const chapterRows = chapters.length
    ? `<div class="chapter-list">${chapters
        .map(
          (chapter) => `<div class="chapter-row">
  <div class="chapter-row__head">
    <span class="chapter-row__title">${esc(chapter.title)}</span>
    <span class="mono muted">${chapter.pct}%</span>
  </div>
  ${brailleBar({ label: chapter.title, value: chapter.pct, max: 100, completed: chapter.pct >= 100 })}
</div>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No chapters tracked yet",
        text: "Chapter progress appears here as you submit drafts.",
      });

  const feedbackRows = reviews.length
    ? `<div class="records">${reviews
        .map(
          (review) => `<article class="review">
  <div class="review__head">
    <strong>${esc(review.chapter)}</strong>
    ${badge(review.status)}
  </div>
  <p class="review__comment">${esc(review.comment)}</p>
</article>`,
        )
        .join("")}</div>`
    : emptyState({
        title: "No advisor feedback yet",
        text: "When your advisor reviews a chapter draft, their notes appear here.",
      });

  const fileList = files.length
    ? `<div class="resource-list">${files.map(resourceRow).join("")}</div>`
    : emptyState({
        title: "No drafts uploaded yet",
        text: `Use Upload draft above to add a file (${UPLOAD_POLICY_LABEL}).`,
      });

  return `<div class="stack">
  ${revisionBanner}
  <article class="card">
    <div class="card__head">
      <div class="card__identity">
        <span class="card__icon" aria-hidden="true">${icon("i-book-2-line", true)}</span>
        <h2 class="card__title">${esc(topic.title)}</h2>
      </div>
      <div class="cluster">
        ${badge(topic.status)}
        ${button({ label: "Topic details", action: "open-inspector", id: "topic", size: "btn--sm" })}
      </div>
    </div>
    ${
      milestones.length
        ? `<div class="milestone-bar">
      <span class="milestone-bar__count">${icon("i-check-circle-line", true)}<span>${done} of ${milestones.length}</span></span>
      <div class="milestone-bar__track">${brailleBar({ label: "Milestone completion", value: done, max: milestones.length })}</div>
      <span class="mono muted">${pct}%</span>
    </div>`
        : ""
    }
    ${branches}
  </article>
  <article class="card">
    ${sectionHeading("Chapter progress")}
    ${chapterRows}
  </article>
  <article class="card">
    ${sectionHeading("Advisor feedback", `<span class="section__count">${plural(reviews.length, "review")}</span>`)}
    ${feedbackRows}
  </article>
  <article class="card">
    ${sectionHeading("Uploaded drafts", `<span class="section__count">${plural(files.length, "file")}</span>`)}
    <p class="muted-block">${esc(UPLOAD_POLICY_LABEL)}.</p>
    ${fileList}
  </article>
</div>`;
}
