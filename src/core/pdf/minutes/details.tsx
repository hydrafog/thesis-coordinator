export function MinutesHeader() {
  return (
    <header
      style={{
        borderBottom: "2px solid #e5e7eb",
        paddingBottom: "16px",
        marginBottom: "24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
      }}
    >
      <div>
        <h1
          style={{
            fontSize: "20px",
            fontWeight: "bold",
            margin: "0 0 4px 0",
          }}
        >
          FACULTY OF COMPUTER SCIENCE
        </h1>
        <p style={{ margin: 0, color: "#6b7280", fontSize: "14px" }}>
          Bachelor Thesis Examination Board
        </p>
      </div>
      <div style={{ textAlign: "right" }}>
        <span
          style={{
            display: "inline-block",
            padding: "4px 8px",
            background: "#ecfdf5",
            color: "#065f46",
            borderRadius: "4px",
            fontSize: "12px",
            fontWeight: 600,
          }}
        >
          OFFICIAL MINUTES
        </span>
      </div>
    </header>
  );
}

interface CandidateData {
  studentName: string;
  studyGroup: string;
  thesisTitle: string;
  coordinatorName: string;
  committeeName: string;
  defenseDate: Date;
  room: string;
}

function CandidateRows({ data }: { data: CandidateData }) {
  return (
    <>
      <tr>
        <td style={{ padding: "6px 0", color: "#6b7280", width: "180px" }}>
          Candidate Name:
        </td>
        <td style={{ padding: "6px 0", fontWeight: "600" }}>
          {data.studentName}
        </td>
      </tr>
      <tr>
        <td style={{ padding: "6px 0", color: "#6b7280" }}>Study Group:</td>
        <td style={{ padding: "6px 0" }}>{data.studyGroup}</td>
      </tr>
      <tr>
        <td style={{ padding: "6px 0", color: "#6b7280" }}>Thesis Title:</td>
        <td style={{ padding: "6px 0", fontStyle: "italic" }}>
          {data.thesisTitle}
        </td>
      </tr>
    </>
  );
}

function DefenseRows({ data }: { data: CandidateData }) {
  return (
    <>
      <tr>
        <td style={{ padding: "6px 0", color: "#6b7280" }}>Supervisor:</td>
        <td style={{ padding: "6px 0" }}>{data.coordinatorName}</td>
      </tr>
      <tr>
        <td style={{ padding: "6px 0", color: "#6b7280" }}>
          Defense Committee:
        </td>
        <td style={{ padding: "6px 0" }}>{data.committeeName}</td>
      </tr>
      <tr>
        <td style={{ padding: "6px 0", color: "#6b7280" }}>Date & Location:</td>
        <td style={{ padding: "6px 0" }}>
          {data.defenseDate.toLocaleDateString()} • Room {data.room}
        </td>
      </tr>
    </>
  );
}

export function CandidateDetails({ data }: { data: CandidateData }) {
  return (
    <section style={{ marginBottom: "24px" }}>
      <h2 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "12px" }}>
        Candidate Details
      </h2>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "14px",
        }}
      >
        <tbody>
          <CandidateRows data={data} />
          <DefenseRows data={data} />
        </tbody>
      </table>
    </section>
  );
}

export function MinutesFooter({
  checksum,
  createdAt,
}: {
  checksum: string;
  createdAt: Date;
}) {
  return (
    <footer
      style={{
        marginTop: "48px",
        paddingTop: "16px",
        borderTop: "1px solid #e5e7eb",
        fontSize: "11px",
        color: "#9ca3af",
        display: "flex",
        justifyContent: "space-between",
      }}
    >
      <span>Checksum: {checksum}</span>
      <span>Generated: {createdAt.toISOString()}</span>
    </footer>
  );
}
