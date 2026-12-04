#set page(
  paper: "a4",
  margin: (top: 2.2cm, bottom: 2.2cm, left: 2.2cm, right: 2.2cm),
  numbering: "1",
  number-align: center,
)
#set text(
  font: ("IBM Plex Serif", "DejaVu Serif", "Liberation Serif"),
  size: 10pt,
  fill: black,
  lang: "en",
)
#set par(justify: true, leading: 0.75em, spacing: 1.15em)

#show heading: it => {
  let size = if it.level == 1 { 15pt } else if it.level == 2 { 12.5pt } else { 11pt }
  set text(weight: "bold", size: size)
  block(above: 1.85em, below: 0.85em, sticky: true, it.body)
}

#set table(
  stroke: none,
  fill: none,
  inset: (x: 6pt, y: 7.5pt),
  align: top + left,
)
#show table.cell: it => {
  set text(size: 10pt, number-type: "lining", number-width: "tabular")
  set par(justify: false, leading: 0.68em)
  it
}
#show table.cell.where(y: 0): set text(weight: "bold")

#set list(indent: 0.5em, spacing: 0.85em)
#set figure(gap: 1.1em)
#show figure: set block(breakable: false, above: 2.1em, below: 2.1em)
#show figure.caption: set text(size: 9.5pt, fill: rgb("#4a4a4a"))
#show raw: set text(font: ("DejaVu Sans Mono", "Liberation Mono", "Courier New"), size: 9.5pt)
#show raw.where(block: true): it => block(inset: (x: 1em, y: 0.8em), radius: 0pt, width: 100%, it)

#import "@preview/fletcher:0.5.8" as fletcher: diagram, edge, node

#align(center)[
  #text(size: 20pt, weight: "bold")[Bachelor Thesis Coordination System]
  #v(0.45em)
  #text(size: 13pt)[Thesis supervision and defense management]
  #v(0.45em)
  #text(
    size: 10.5pt,
    fill: rgb("#4a4a4a"),
  )[Repository: #link("https://github.com/hydrafog/thesis-coordinator")[`github.com/hydrafog/thesis-coordinator`]]
]

#v(0.8em)

= Overview

The web application manages the bachelor thesis process from topic selection to final grading. It consolidates topic proposals, draft reviews, similarity checks, defense scheduling, and committee grading into a single workflow for students, supervisors, committees, and faculty administrators, replacing scattered email threads and manual spreadsheets.

= Actors

#table(
  columns: (1.1fr, 2.8fr),
  table.header([Actor], [Responsibilities]),
  [Student],
  [Selects a coordinator, submits proposals and drafts, messages the supervisor, and views defense schedules and results.],

  [Coordinator],
  [Supervises 5–7 students, approves proposals, reviews drafts, sets deadlines, checks similarity, and submits a supervisor report.],

  [Committee member], [Enters defense grades in the online gradebook.],
  [Committee president], [Controls grading sessions, reviews the computed average, and approves the defense minutes.],
  [Secretary / administrator],
  [Manages accounts, committees, defense slots, document checks, and administrative reports.],
)

= Core capabilities

#table(
  columns: (1.05fr, 2.25fr, 0.55fr),
  table.header([Requirement], [Implementation], [Cases]),
  [Authentication], [University-domain Google sign-in via Auth.js; password login for demonstration accounts.], [1],
  [Persistent data], [PostgreSQL with Prisma for users, proposals, submissions, committees, and grades.], [1–9],
  [Live synchronization], [Socket.io events for coordinator capacity, private messaging, and live grading.], [2, 4, 9],
  [File storage], [Private MinIO buckets for profile photos, thesis drafts, and generated PDFs.], [1, 3, 5, 8],
  [Event email],
  [SMTP notifications for registration, proposal decisions, deadline reminders, schedules, and grades.],
  [1, 3, 7, 9],
)

#pagebreak()

= Application architecture

The system runs as a Next.js application backed by PostgreSQL, private MinIO object storage, and a Socket.io event server. Server actions and route handlers validate inputs and role permissions before mutating database records, then emit real-time events to connected clients after the transaction commits.

#figure(
  align(center)[
    #diagram(
      spacing: (22mm, 12mm),
      node-stroke: 0.65pt,
      node-fill: white,
      node-inset: 9pt,
      node-outset: 2pt,
      node((0, 0), align(center)[*Topic approval*\ Proposal and assignment], corner-radius: 3pt),
      node((1, 0), align(center)[*Supervision*\ Drafts and feedback], corner-radius: 3pt),
      node((2, 0), align(center)[*Defense*\ Slots and grading], corner-radius: 3pt),
      edge((0, 0), (1, 0), "->"),
      edge((1, 0), (2, 0), "->"),
    )
  ],
  caption: [Three-stage thesis workflow.],
)

Docker Compose orchestrates Next.js, Socket.io, PostgreSQL, and MinIO. Cloudflare Tunnel terminates HTTPS without exposing container ports directly, while Google OAuth and the SMTP relay operate as external services. File downloads require signed authorization checks, and PostgreSQL runs automated nightly backups.

#figure(
  align(center)[
    #diagram(
      spacing: (22mm, 11mm),
      node-stroke: 0.65pt,
      node-fill: white,
      node-inset: 9pt,
      node-outset: 2pt,
      node((0, 0), align(center)[*Browser*\ HTTPS client], corner-radius: 3pt),
      node((1, 0), align(center)[*Next.js*\ Application server], corner-radius: 3pt),
      node((1, -1), align(center)[*Google*\ OAuth provider], corner-radius: 3pt),
      node((1, 1), align(center)[*SMTP*\ Email relay], corner-radius: 3pt),
      node((2, -1), align(center)[*PostgreSQL*\ Relational data], corner-radius: 3pt),
      node((2, 0), align(center)[*MinIO*\ Object storage], corner-radius: 3pt),
      node((2, 1), align(center)[*Socket.io*\ Event server], corner-radius: 3pt),
      edge((0, 0), (1, 0), "->"),
      edge((1, 0), (1, -1), "->"),
      edge((1, 0), (1, 1), "->"),
      edge((1, 0), (2, -1), "->"),
      edge((1, 0), (2, 0), "->"),
      edge((1, 0), (2, 1), "->"),
    )
  ],
  caption: [System components and primary connections.],
)

= Technology stack

#table(
  columns: (1.05fr, 2.7fr),
  table.header([Layer], [Technology]),
  [UI and server], [Next.js 15, React, TypeScript, Tailwind CSS, shadcn/ui, Zod],
  [Identity], [Auth.js with Google OAuth],
  [Persistence], [PostgreSQL 16, Prisma ORM],
  [Real-time events], [Socket.io, Node.js],
  [File and PDF handling], [MinIO, `@react-pdf/renderer`, `pdf-parse`],
  [Notifications], [Nodemailer over SMTP],
  [Deployment], [Docker Compose, Cloudflare Tunnel, GitHub Actions],
)

#pagebreak()

= Use cases

#table(
  columns: (1.15fr, 0.75fr, 2.7fr),
  table.header([Use case], [Actors], [Main behavior]),
  [*1. Authentication and profile*],
  [Student, coordinator, admin],
  [Google sign-in creates a role profile. Students set their study group; coordinators configure research areas and a 5–7 student quota. Registration triggers a confirmation email.],

  [*2. Topic proposal*],
  [Student, coordinator],
  [Students filter coordinators by research area and open capacity, then submit a topic proposal. Notifications and remaining quota counts update live.],

  [*3. Approval and deadlines*],
  [Coordinator, student],
  [Coordinators approve, reject, or request revisions. Approval decrements available capacity and generates a signed assignment PDF. Scheduled milestones send email reminders.],

  [*4. Private messaging*],
  [Student, coordinator],
  [Supervisor-student chat supports read receipts and typing indicators. Offline recipients receive email alerts for unread messages.],

  [*5. Files and submissions*],
  [Student, coordinator],
  [Students upload versioned PDF or ZIP archives in chat or against milestones. Uploads exceeding 50 MB or outside allowed formats are rejected.],

  [*6. Review and similarity*],
  [Coordinator],
  [Coordinators annotate chapter drafts and request revisions. Text comparison scores submissions against stored theses before the coordinator uploads the final report.],

  [*7. Defense scheduling*],
  [Admin, committee, student],
  [Administrators assign 20-minute defense slots and reorder candidates. Overlapping committee assignments are flagged, and finalized schedules are emailed.],

  [*8. Defense file*],
  [Student, admin],
  [Students upload the final thesis, coordinator report, and similarity report. Administrators verify completeness or return the dossier for correction.],

  [*9. Live gradebook*],
  [President, committee],
  [Committee members enter grades independently as the mean updates live. Closing the session locks scores, generates the defense minutes PDF, and emails results.],
)

#pagebreak()

= Data model

- *Identity:* `User`, `StudentProfile`, `CoordinatorProfile`.
- *Topic and supervision:* `Proposal`, `Milestone`, `Conversation`, `Message`, `Attachment`, `Submission`, `Review`.
- *Defense:* `Committee`, `DefenseSlot`, `DefenseFile`, `GradingSession`, `Grade`.

An atomic conditional update increments a coordinator's accepted proposal count only while below quota, preventing over-allocation under concurrent approvals. `Proposal` and `GradingSession` records enforce state-machine transitions inside database transactions.

= Design patterns

- *Repository and service layer:* isolates Prisma queries and domain validation from React components and route handlers.
- *Observer:* broadcasts message events, coordinator capacity changes, and live grade updates over Socket.io.
- *State machine:* restricts proposal lifecycle and grading session transitions to valid state paths.
- *Strategy:* decouples similarity scoring from the underlying text-comparison algorithm.
- *Builder:* assembles standardized layouts for assignment and defense-minutes PDFs.
- *Middleware:* enforces session authentication and role-based route authorization.

= Team responsibilities

#table(
  columns: (0.45fr, 0.55fr, 1.15fr, 2.45fr),
  table.header([Member], [Cases], [Shared infrastructure], [Implementation scope]),
  [1],
  [1–3],
  [Authentication, email],
  [User profiles, coordinator directory and quota management, topic proposals, approval workflow, assignment PDF generation, milestones, and deadline reminders.],

  [2],
  [4–6],
  [Real-time server, storage],
  [Private messaging, authorized MinIO uploads and downloads, versioned draft submissions, chapter reviews, and local similarity checking.],

  [3],
  [7–9],
  [Schema, CI/CD, deployment],
  [Committee and slot scheduling, defense dossier verification, live committee gradebook, minutes PDF generation, and Docker deployment.],
)
