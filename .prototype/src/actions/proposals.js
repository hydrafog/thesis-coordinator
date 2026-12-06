import {
  LIMITS,
  OPEN_PROPOSAL_STATUSES,
  STUDENT_NAME,
} from "../config/constants.js";
import { cleanText } from "../core/validation.js";
import { todayIso } from "../core/format.js";
import {
  activeTopicOf,
  coordinatorByName,
  freePlaces,
} from "../core/selectors.js";

function readTopic(values) {
  const topic = {
    title: cleanText(values.title, LIMITS.topicTitle),
    objectives: cleanText(values.objectives, LIMITS.topicObjectives),
    technologies: cleanText(values.technologies, LIMITS.topicTechnologies),
    description: cleanText(values.description, LIMITS.topicDescription),
  };
  return topic.title && topic.objectives && topic.description ? topic : null;
}

export function proposeTopic(state, values) {
  if (activeTopicOf(state, STUDENT_NAME)) {
    return { changed: false, message: "You already have one active proposal." };
  }
  const coordinator = coordinatorByName(state, values.coordinator);
  if (!coordinator || freePlaces(state, coordinator.name) <= 0) {
    return { changed: false, message: "This advisor has no open student spots." };
  }
  const topic = readTopic(values);
  if (!topic) {
    return { changed: false, message: "Fill in the required topic fields." };
  }
  state.proposals.push({
    id: `p-${Date.now()}`,
    student: STUDENT_NAME,
    coordinator: coordinator.name,
    ...topic,
    status: "submitted",
    updated: todayIso(),
  });
  return { changed: true, message: "Topic proposal sent to your advisor." };
}

export function reviseTopic(state, id, values) {
  const proposal = state.proposals.find((item) => item.id === id);
  if (!proposal || proposal.status !== "changes-requested") {
    return {
      changed: false,
      message: "This proposal has no requested revisions.",
    };
  }
  const topic = readTopic(values);
  if (!topic) {
    return { changed: false, message: "Fill in the required topic fields." };
  }
  Object.assign(proposal, topic, {
    status: "submitted",
    editNote: "",
    updated: todayIso(),
  });
  return { changed: true, message: "Updated proposal sent for review." };
}

export function decideProposal(state, id, decision, editNote = "") {
  const proposal = state.proposals.find((item) => item.id === id);
  if (!proposal || !OPEN_PROPOSAL_STATUSES.includes(proposal.status)) {
    return { changed: false, message: "This proposal is already decided." };
  }
  if (decision === "approved" && freePlaces(state, proposal.coordinator) <= 0) {
    return { changed: false, message: "All student spots are filled." };
  }
  proposal.status = decision;
  proposal.updated = todayIso();
  if (decision === "changes-requested") {
    proposal.editNote = cleanText(editNote, LIMITS.reviewComment);
  }
  const messages = {
    approved: "Proposal approved.",
    rejected: "Proposal rejected.",
    "changes-requested": "Revision request sent to student.",
  };
  return { changed: true, message: messages[decision] ?? "Proposal updated." };
}
