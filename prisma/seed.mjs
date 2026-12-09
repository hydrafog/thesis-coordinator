import bcrypt from "bcryptjs";
import {
  AccountStatus,
  CommitteeMemberRole,
  DossierItemType,
  DossierState,
  ItemStatus,
  MilestoneState,
  PrismaClient,
  ProposalState,
  ThesisStatus,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();
const DEMO_PASS = "demo123";

async function upsertUser({ email, name, hashedPassword, roles }) {
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      status: AccountStatus.ACTIVE,
      emailVerified: new Date(),
    },
    create: {
      email,
      name,
      hashedPassword,
      status: AccountStatus.ACTIVE,
      emailVerified: new Date(),
    },
  });

  for (const role of roles) {
    await prisma.roleAssignment.upsert({
      where: { userId_role: { userId: user.id, role } },
      update: {},
      create: { userId: user.id, role },
    });
  }

  return user;
}

async function main() {
  const hashedPassword = await bcrypt.hash(DEMO_PASS, 10);

  const clara = await upsertUser({
    email: "student@student.univ.edu",
    name: "Clara Oswald",
    hashedPassword,
    roles: [UserRole.STUDENT],
  });

  const liam = await upsertUser({
    email: "liam@student.univ.edu",
    name: "Liam Vance",
    hashedPassword,
    roles: [UserRole.STUDENT],
  });

  const hana = await upsertUser({
    email: "hana@student.univ.edu",
    name: "Hana Tanaka",
    hashedPassword,
    roles: [UserRole.STUDENT],
  });

  const martha = await upsertUser({
    email: "coordinator@univ.edu",
    name: "Dr. Martha Jones",
    hashedPassword,
    roles: [UserRole.COORDINATOR],
  });

  const turing = await upsertUser({
    email: "turing@univ.edu",
    name: "Prof. Alan Turing",
    hashedPassword,
    roles: [UserRole.COORDINATOR, UserRole.COMMITTEE_MEMBER],
  });

  const sarah = await upsertUser({
    email: "sarah@univ.edu",
    name: "Dr. Sarah Jane",
    hashedPassword,
    roles: [UserRole.COORDINATOR, UserRole.COMMITTEE_MEMBER],
  });

  const president = await upsertUser({
    email: "president@univ.edu",
    name: "Prof. Radu Ionescu",
    hashedPassword,
    roles: [UserRole.COMMITTEE_PRESIDENT, UserRole.COORDINATOR],
  });

  await upsertUser({
    email: "admin@univ.edu",
    name: "Faculty Secretary",
    hashedPassword,
    roles: [UserRole.ADMINISTRATOR, UserRole.SECRETARY],
  });

  await prisma.studentProfile.upsert({
    where: { userId: clara.id },
    update: { studyGroup: "341C1" },
    create: { userId: clara.id, studyGroup: "341C1" },
  });

  const liamProfile = await prisma.studentProfile.upsert({
    where: { userId: liam.id },
    update: { studyGroup: "341C1" },
    create: { userId: liam.id, studyGroup: "341C1" },
  });

  const hanaProfile = await prisma.studentProfile.upsert({
    where: { userId: hana.id },
    update: { studyGroup: "342C2" },
    create: { userId: hana.id, studyGroup: "342C2" },
  });

  const marthaProfile = await prisma.coordinatorProfile.upsert({
    where: { userId: martha.id },
    update: {
      researchAreas: "Human-computer interaction, Applied AI",
      quota: 6,
    },
    create: {
      userId: martha.id,
      researchAreas: "Human-computer interaction, Applied AI",
      quota: 6,
      acceptedCount: 1,
    },
  });

  await prisma.coordinatorProfile.upsert({
    where: { userId: turing.id },
    update: {
      researchAreas: "Machine learning, Algorithms",
      quota: 5,
    },
    create: {
      userId: turing.id,
      researchAreas: "Machine learning, Algorithms",
      quota: 5,
      acceptedCount: 0,
    },
  });

  await prisma.coordinatorProfile.upsert({
    where: { userId: sarah.id },
    update: {
      researchAreas: "Software engineering, Security",
      quota: 7,
    },
    create: {
      userId: sarah.id,
      researchAreas: "Software engineering, Security",
      quota: 7,
      acceptedCount: 0,
    },
  });

  await prisma.coordinatorProfile.upsert({
    where: { userId: president.id },
    update: {
      researchAreas: "Distributed systems, Formal verification",
      quota: 5,
    },
    create: {
      userId: president.id,
      researchAreas: "Distributed systems, Formal verification",
      quota: 5,
      acceptedCount: 0,
    },
  });

  let liamThesis = await prisma.thesis.findFirst({
    where: { studentId: liamProfile.id },
  });

  if (!liamThesis) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    liamThesis = await prisma.thesis.create({
      data: {
        studentId: liamProfile.id,
        coordinatorId: marthaProfile.id,
        title: "Accessible University Scheduling",
        description:
          "Design and evaluate an accessible timetable and defense scheduling workflow for students and faculty.",
        status: ThesisStatus.IN_PROGRESS,
        proposals: {
          create: {
            title: "Accessible University Scheduling",
            description:
              "Design and evaluate an accessible timetable and defense scheduling workflow for students and faculty.",
            objectives:
              "Audit accessibility gaps, implement keyboard-first scheduling views, and benchmark task completion.",
            technologies: "Next.js, TypeScript, PostgreSQL, ARIA",
            state: ProposalState.APPROVED,
            revision: 1,
          },
        },
        milestones: {
          create: [
            {
              title: "Literature Review & Architecture",
              description:
                "Survey accessibility guidelines and draft system design.",
              dueAt: new Date(now - 5 * dayMs),
              completedAt: new Date(now - 6 * dayMs),
              state: MilestoneState.COMPLETED,
            },
            {
              title: "Chapter 2 Implementation Draft",
              description: "Upload prototype source archive and chapter draft.",
              dueAt: new Date(now + 3 * dayMs),
              state: MilestoneState.PENDING,
            },
            {
              title: "Final Thesis Submission",
              description:
                "Complete thesis PDF for similarity check and defense dossier.",
              dueAt: new Date(now + 20 * dayMs),
              state: MilestoneState.PENDING,
            },
          ],
        },
        conversation: {
          create: {
            participants: {
              create: [{ userId: liam.id }, { userId: martha.id }],
            },
          },
        },
      },
    });

    await prisma.coordinatorProfile.update({
      where: { id: marthaProfile.id },
      data: { acceptedCount: 1 },
    });

    await prisma.auditEvent.create({
      data: {
        actorId: martha.id,
        action: "proposal.decided",
        targetType: "Thesis",
        targetId: liamThesis.id,
        metadata: { result: "approved", reason: "Strong accessibility scope." },
      },
    });
  }

  const liamDefenseFile = await prisma.defenseFile.upsert({
    where: { thesisId: liamThesis.id },
    update: {},
    create: {
      thesisId: liamThesis.id,
      state: DossierState.DRAFT,
      items: {
        create: [
          {
            type: DossierItemType.FINAL_THESIS,
            name: "Final thesis document",
            status: ItemStatus.PENDING,
          },
          {
            type: DossierItemType.COORDINATOR_REPORT,
            name: "Supervisor evaluation report",
            status: ItemStatus.PENDING,
          },
          {
            type: DossierItemType.SIMILARITY_REPORT,
            name: "Plagiarism similarity report",
            status: ItemStatus.PENDING,
          },
          {
            type: DossierItemType.APPROVAL_RECORD,
            name: "Thesis Assignment Record",
            status: ItemStatus.COMPLETE,
          },
        ],
      },
    },
  });

  await prisma.defenseFileItem.upsert({
    where: {
      defenseFileId_type: {
        defenseFileId: liamDefenseFile.id,
        type: DossierItemType.APPROVAL_RECORD,
      },
    },
    update: { status: ItemStatus.COMPLETE },
    create: {
      defenseFileId: liamDefenseFile.id,
      type: DossierItemType.APPROVAL_RECORD,
      name: "Thesis Assignment Record",
      status: ItemStatus.COMPLETE,
    },
  });

  const existingHanaThesis = await prisma.thesis.findFirst({
    where: { studentId: hanaProfile.id },
  });

  if (!existingHanaThesis) {
    await prisma.thesis.create({
      data: {
        studentId: hanaProfile.id,
        coordinatorId: marthaProfile.id,
        title: "Explainable AI for Student Feedback",
        description:
          "Build an interactive dashboard that explains automated assessment rubrics to undergraduate students.",
        status: ThesisStatus.PROPOSED,
        proposals: {
          create: {
            title: "Explainable AI for Student Feedback",
            description:
              "Build an interactive dashboard that explains automated assessment rubrics to undergraduate students.",
            objectives:
              "Compare explanation formats in a controlled user study with 30 students.",
            technologies: "Python, React, TypeScript",
            state: ProposalState.SUBMITTED,
            revision: 1,
          },
        },
      },
    });
  }

  const existingCommittee = await prisma.committee.findFirst({
    where: { name: "Examination Committee A" },
  });

  if (!existingCommittee) {
    await prisma.committee.create({
      data: {
        name: "Examination Committee A",
        members: {
          create: [
            { userId: president.id, role: CommitteeMemberRole.PRESIDENT },
            { userId: turing.id, role: CommitteeMemberRole.MEMBER },
            { userId: sarah.id, role: CommitteeMemberRole.MEMBER },
          ],
        },
      },
    });
  }

  process.stdout.write("Database seed complete.\n");
}

main()
  .catch((error) => {
    process.stderr.write(`${String(error)}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
