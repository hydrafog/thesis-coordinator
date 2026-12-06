import {
  COORDINATOR_NAME,
  LIMITS,
  ROLES,
  STUDENT_NAME,
  UPLOAD_POLICY_LABEL,
} from "../config/constants.js";
import { esc } from "../core/html.js";
import {
  activeTopicOf,
  messagesWith,
  supervisedStudents,
} from "../core/selectors.js";
import { avatarMarkup } from "../components/avatar.js";
import { button } from "../components/button.js";
import { fileIcon, icon } from "../components/icon.js";
import { person } from "../components/person.js";

function participantsFor(state) {
  if (state.role === ROLES.coordinator) {
    return supervisedStudents(state, COORDINATOR_NAME).map(
      (proposal) => proposal.student,
    );
  }
  const topic = activeTopicOf(state, STUDENT_NAME);
  return topic && topic.status === "approved" ? [topic.coordinator] : [];
}

function lockedMarkup() {
  return `<section class="chat--locked">
  <h2 class="section__label">Messages open after topic approval</h2>
  <p class="muted-block">Once your advisor approves your topic proposal, your private conversation appears here.</p>
  ${button({ label: "Back to My Thesis", action: "go", id: "my-thesis", href: "#my-thesis", variant: "btn--primary" })}
</section>`;
}

function bubbleFor(message, identity) {
  const mine = message.from === identity;
  const text = message.text ? `<p>${esc(message.text)}</p>` : "";
  const file = message.attachment
    ? `<span class="bubble__file">${fileIcon(message.attachment)}<span>${esc(message.attachment)}</span></span>`
    : "";
  return `<div class="bubble-row" data-mine="${mine}">
  <div class="bubble">${text}${file}</div>
  <span class="bubble__stamp">${esc(message.from)}, ${esc(message.time)}</span>
</div>`;
}

export function renderChat({ state, ui }) {
  const participants = participantsFor(state);
  if (!participants.length) {
    return lockedMarkup();
  }
  const thread = participants.includes(ui.activeThread)
    ? ui.activeThread
    : participants[0];
  const identity =
    state.role === ROLES.coordinator ? COORDINATOR_NAME : STUDENT_NAME;
  const topic =
    state.role === ROLES.coordinator
      ? activeTopicOf(state, thread)
      : activeTopicOf(state, STUDENT_NAME);
  const messages = messagesWith(
    state,
    state.role === ROLES.coordinator ? thread : STUDENT_NAME,
  );
  const people = participants
    .map(
      (name) => `<button class="chat__thread" type="button" data-action="select-thread" data-id="${esc(name)}" aria-pressed="${name === thread}">
  ${avatarMarkup(name, "md")}
  <span class="person__name">${esc(name)}</span>
</button>`,
    )
    .join("");

  const log = messages.length
    ? messages.map((message) => bubbleFor(message, identity)).join("")
    : `<p class="muted-block">No messages yet. Write a message to ${esc(thread)}.</p>`;

  const singleClass = participants.length <= 1 ? " chat--single" : "";

  return `<div class="chat${singleClass}">
  <div class="chat__people" role="group" aria-label="Conversations">${people}</div>
  <section class="chat__main" aria-label="Thesis conversation">
    <header class="chat__head">
      ${person(thread, topic?.title ?? "Thesis supervision", "md")}
      ${button({ label: "Thesis and files", action: "open-inspector", id: "thread-details", size: "btn--sm", icon: icon("i-layout-rightbar-open-line", true) })}
    </header>
    <div class="chat__log" id="chat-log" role="log" aria-live="polite" aria-label="Messages with ${esc(thread)}">${log}</div>
    <form class="chat__composer" data-submit="message" novalidate>
      <div class="chat__composer-row">
        <label class="btn btn--sm file-picker" for="chat-attachment">${icon("i-add-line", true)}<span>Attach</span><input class="sr-only" id="chat-attachment" name="file" type="file" accept=".pdf,.zip" data-change="chat-attach"></label>
        <label class="sr-only" for="message-input">Write a message</label>
        <textarea class="textarea" id="message-input" name="text" rows="1" maxlength="${LIMITS.message}" data-keydown="compose" placeholder="Message ${esc(thread)}"></textarea>
        <button class="btn btn--primary" type="submit">${icon("i-send-line", true)}<span>Send</span></button>
      </div>
      <p class="chat__composer-note" id="chat-file-note">${esc(UPLOAD_POLICY_LABEL)}.</p>
    </form>
  </section>
</div>`;
}
