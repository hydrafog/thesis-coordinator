import React from "react";
import { createHash } from "crypto";
import {
  CandidateDetails,
  MinutesFooter,
  MinutesHeader,
} from "./minutes/details";
import { ScoresTable, SignaturesSection } from "./minutes/scores";
import { SimplePdfBuilder } from "./simple-pdf";
import type { DefenseMinutesDomain } from "@/features/grading/domain/minutes";

export interface DefenseMinutesProps {
  data: DefenseMinutesDomain;
}

export const DefenseMinutesDocument: React.FC<DefenseMinutesProps> = ({
  data,
}) => {
  return (
    <div
      style={{
        fontFamily: "system-ui, sans-serif",
        padding: "40px",
        maxWidth: "800px",
        margin: "0 auto",
        color: "#111827",
        lineHeight: 1.5,
      }}
    >
      <MinutesHeader />

      <CandidateDetails data={data} />

      <ScoresTable scores={data.scores} finalAverage={data.finalAverage} />

      <SignaturesSection scores={data.scores} />

      <MinutesFooter checksum={data.checksum} createdAt={data.createdAt} />
    </div>
  );
};

export function generateDefenseMinutesDocument(
  data: Omit<
    DefenseMinutesDomain,
    "id" | "pdfKey" | "checksum" | "createdAt" | "status"
  >,
): {
  buffer: Buffer;
  checksum: string;
  pdfKey: string;
} {
  const builder = new SimplePdfBuilder()
    .addHeader(
      "OFFICIAL DEFENSE MINUTES",
      "Faculty of Computer Science - Bachelor Thesis Examination Board",
    )
    .addField("Candidate", data.studentName)
    .addField("Study Group", data.studyGroup)
    .addField("Thesis Title", data.thesisTitle)
    .addField("Supervisor", data.coordinatorName)
    .addField("Committee", data.committeeName)
    .addField("Defense Date", data.defenseDate.toISOString().slice(0, 10))
    .addField("Room", data.room)
    .addHeading("Evaluation Scores");

  for (const score of data.scores) {
    builder.addLine(
      `${score.memberName} (${score.role}) - ${score.criterion}: ${score.score.toFixed(2)} / 10.00`,
    );
  }

  builder
    .addHeading("Final Decision")
    .addField("Final Computed Grade", `${data.finalAverage.toFixed(2)} / 10.00`)
    .addField("Status", "FINALIZED")
    .addField("Generated (UTC)", new Date().toISOString());

  const buffer = builder.build();
  const checksum = createHash("sha256").update(buffer).digest("hex");
  const studentSlug = data.studentName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const pdfKey = `minutes/defense-minutes-${studentSlug || "candidate"}-${checksum.slice(0, 8)}.pdf`;

  return {
    buffer,
    checksum,
    pdfKey,
  };
}
