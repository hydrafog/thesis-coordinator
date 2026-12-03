import { describe, expect, it } from "vitest";
import {
  milestoneReminderNotice,
  proposalDecisionNotice,
  proposalSubmittedAlert,
  registrationConfirmation,
  unreadMessageAlert,
} from "@/core/mail/templates";

describe("mail templates", () => {
  it("renders registration confirmation", () => {
    const mail = registrationConfirmation({
      recipientName: "Elena Popescu",
      verifyUrl: "http://localhost:3000/api/auth/verify?token=abc",
    });
    expect(mail.subject).toContain("Confirm");
    expect(mail.text).toContain("Elena Popescu");
    expect(mail.text).toContain("token=abc");
  });

  it("renders proposal submission and decision templates", () => {
    const submitted = proposalSubmittedAlert({
      coordinatorName: "Dr. Ionescu",
      studentName: "Elena Popescu",
      thesisTitle: "Distributed Consensus",
      link: "http://localhost:3000/students",
    });
    expect(submitted.subject).toContain("Elena Popescu");
    expect(submitted.text).toContain("Distributed Consensus");

    const decision = proposalDecisionNotice({
      studentName: "Elena Popescu",
      coordinatorName: "Dr. Ionescu",
      thesisTitle: "Distributed Consensus",
      decision: "changes_requested",
      reason: "Clarify evaluation metrics.",
      link: "http://localhost:3000/proposals",
    });
    expect(decision.subject).toContain("Revisions requested");
    expect(decision.text).toContain("Clarify evaluation metrics.");
  });

  it("renders milestone reminders and preserves unread message alert", () => {
    const reminder = milestoneReminderNotice({
      recipientName: "Elena Popescu",
      thesisTitle: "Distributed Consensus",
      milestoneTitle: "Chapter 1 Draft",
      dueDate: "2026-05-01",
      daysRemaining: 3,
      link: "http://localhost:3000/supervision",
    });
    expect(reminder.subject).toContain("Chapter 1 Draft");
    expect(reminder.text).toContain("due in 3 day(s)");

    const unread = unreadMessageAlert({
      recipientName: "Elena",
      senderName: "Dr. Ionescu",
      thesisTitle: "Distributed Consensus",
      link: "http://localhost:3000/messages",
    });
    expect(unread.subject).toContain("Dr. Ionescu");
  });
});
