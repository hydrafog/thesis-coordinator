export interface MailTemplate {
  subject: string;
  text: string;
}

export function unreadMessageAlert(input: {
  recipientName: string;
  senderName: string;
  thesisTitle: string;
  link: string;
}): MailTemplate {
  return {
    subject: `New message from ${input.senderName}`,
    text: [
      `Hello ${input.recipientName},`,
      "",
      `${input.senderName} sent you a message about "${input.thesisTitle}".`,
      `Read it here: ${input.link}`,
    ].join("\n"),
  };
}

export function registrationConfirmation(input: {
  recipientName: string;
  verifyUrl: string;
}): MailTemplate {
  return {
    subject: "Confirm your Thesis Coordinator account",
    text: [
      `Hello ${input.recipientName},`,
      "",
      "Your university account has been registered in Thesis Coordinator.",
      `Confirm your email address here: ${input.verifyUrl}`,
      "",
      "This confirmation link expires in 24 hours.",
    ].join("\n"),
  };
}

export function proposalSubmittedAlert(input: {
  coordinatorName: string;
  studentName: string;
  thesisTitle: string;
  link: string;
}): MailTemplate {
  return {
    subject: `New thesis proposal from ${input.studentName}`,
    text: [
      `Hello ${input.coordinatorName},`,
      "",
      `${input.studentName} submitted a bachelor thesis proposal: "${input.thesisTitle}".`,
      `Review and decide here: ${input.link}`,
    ].join("\n"),
  };
}

export function proposalDecisionNotice(input: {
  studentName: string;
  coordinatorName: string;
  thesisTitle: string;
  decision: "approved" | "rejected" | "changes_requested";
  reason?: string | null;
  link: string;
}): MailTemplate {
  const heading =
    input.decision === "approved"
      ? `Proposal approved: ${input.thesisTitle}`
      : input.decision === "changes_requested"
        ? `Revisions requested: ${input.thesisTitle}`
        : `Proposal rejected: ${input.thesisTitle}`;

  const summary =
    input.decision === "approved"
      ? `${input.coordinatorName} approved your thesis proposal "${input.thesisTitle}". Your signed assignment record is now available.`
      : input.decision === "changes_requested"
        ? `${input.coordinatorName} requested revisions on your thesis proposal "${input.thesisTitle}".`
        : `${input.coordinatorName} rejected your thesis proposal "${input.thesisTitle}".`;

  const lines = [`Hello ${input.studentName},`, "", summary];
  if (input.reason && input.reason.trim().length > 0) {
    lines.push("", `Coordinator note: ${input.reason.trim()}`);
  }
  lines.push("", `Open your thesis workspace: ${input.link}`);

  return {
    subject: heading,
    text: lines.join("\n"),
  };
}

export function milestoneReminderNotice(input: {
  recipientName: string;
  thesisTitle: string;
  milestoneTitle: string;
  dueDate: string;
  daysRemaining: number;
  link: string;
}): MailTemplate {
  const timing =
    input.daysRemaining < 0
      ? `overdue by ${Math.abs(input.daysRemaining)} day(s)`
      : input.daysRemaining === 0
        ? "due today"
        : `due in ${input.daysRemaining} day(s)`;

  return {
    subject: `Milestone reminder: ${input.milestoneTitle}`,
    text: [
      `Hello ${input.recipientName},`,
      "",
      `The milestone "${input.milestoneTitle}" for "${input.thesisTitle}" is ${timing} (${input.dueDate}).`,
      `View milestones and upload progress: ${input.link}`,
    ].join("\n"),
  };
}
