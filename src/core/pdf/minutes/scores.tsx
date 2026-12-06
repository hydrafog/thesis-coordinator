interface ScoreEntry {
  memberName: string;
  role: string;
  criterion: string;
  score: number;
}

function ScoresTableHead() {
  return (
    <thead>
      <tr style={{ background: "#f9fafb", textAlign: "left" }}>
        <th
          style={{
            padding: "8px 12px",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          Committee Member
        </th>
        <th
          style={{
            padding: "8px 12px",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          Role
        </th>
        <th
          style={{
            padding: "8px 12px",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          Criterion
        </th>
        <th
          style={{
            padding: "8px 12px",
            borderBottom: "1px solid #e5e7eb",
            textAlign: "right",
          }}
        >
          Score (1–10)
        </th>
      </tr>
    </thead>
  );
}

function ScoreRow({ score }: { score: ScoreEntry }) {
  return (
    <tr style={{ borderBottom: "1px solid #f3f4f6" }}>
      <td style={{ padding: "8px 12px", fontWeight: "500" }}>
        {score.memberName}
      </td>
      <td style={{ padding: "8px 12px", color: "#6b7280" }}>{score.role}</td>
      <td style={{ padding: "8px 12px", color: "#6b7280" }}>
        {score.criterion}
      </td>
      <td
        style={{
          padding: "8px 12px",
          textAlign: "right",
          fontWeight: "600",
        }}
      >
        {score.score.toFixed(2)}
      </td>
    </tr>
  );
}

export function ScoresTable({
  scores,
  finalAverage,
}: {
  scores: ScoreEntry[];
  finalAverage: number;
}) {
  return (
    <section style={{ marginBottom: "24px" }}>
      <h2 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px" }}>
        Evaluation Scores
      </h2>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "14px",
          border: "1px solid #e5e7eb",
        }}
      >
        <ScoresTableHead />
        <tbody>
          {scores.map((score, i) => (
            <ScoreRow key={i} score={score} />
          ))}
        </tbody>
        <tfoot>
          <tr style={{ background: "#f9fafb", fontWeight: "bold" }}>
            <td colSpan={3} style={{ padding: "12px", textAlign: "right" }}>
              Final Computed Grade:
            </td>
            <td
              style={{
                padding: "12px",
                textAlign: "right",
                fontSize: "16px",
                color: "#065f46",
              }}
            >
              {finalAverage.toFixed(2)} / 10.00
            </td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

function SignatureBox({ title, name }: { title: string; name: string }) {
  return (
    <div
      style={{
        flex: 1,
        borderTop: "1px solid #9ca3af",
        paddingTop: "8px",
      }}
    >
      <p style={{ margin: 0, fontSize: "12px", fontWeight: 600 }}>{title}</p>
      <p style={{ margin: 0, fontSize: "11px", color: "#6b7280" }}>{name}</p>
    </div>
  );
}

export function SignaturesSection({ scores }: { scores: ScoreEntry[] }) {
  return (
    <section style={{ marginTop: "48px" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "600", marginBottom: "32px" }}>
        Signatures
      </h2>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "24px",
        }}
      >
        <SignatureBox
          title="Committee President"
          name={
            scores.find((s) => s.role === "PRESIDENT")?.memberName ??
            "President"
          }
        />
        <SignatureBox
          title="Committee Member"
          name={
            scores.filter((s) => s.role === "MEMBER")[0]?.memberName ?? "Member"
          }
        />
        <SignatureBox
          title="Committee Member"
          name={
            scores.filter((s) => s.role === "MEMBER")[1]?.memberName ?? "Member"
          }
        />
      </div>
    </section>
  );
}
