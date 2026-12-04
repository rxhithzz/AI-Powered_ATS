import path from "path";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import {
  ApplicationStatus,
  InterviewStatus,
  JobStatus,
  PrismaClient,
  Role,
  SkillSource,
} from "@prisma/client";
import { scoreMatch } from "../src/services/matching";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("❌ DATABASE_URL is missing in server/.env");
  process.exit(1);
}

let dbName = "";
try {
  dbName = new URL(dbUrl).pathname.replace(/^\/+/, "");
} catch {
  console.error("❌ DATABASE_URL is not a valid URL");
  process.exit(1);
}

if (!dbName || dbName.endsWith("_test")) {
  console.error(
    `❌ Refusing to run seed script against "${dbName}". DATABASE_URL must point to the main database (e.g. ats_db), not a *_test database.`
  );
  process.exit(1);
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: dbUrl,
    },
  },
});

async function main() {
  const rows = await prisma.$queryRaw<Array<{ current_database: string }>>`SELECT current_database()`;
  const connectedDb = rows[0]?.current_database || "";
  if (!connectedDb || connectedDb.endsWith("_test")) {
    throw new Error(
      `Refusing to truncate/seed "${connectedDb}". Connected database must not end in "_test".`
    );
  }

  console.log(`Connected to database: ${connectedDb}`);
  console.log("Clearing existing tables...");

  // Clear all tables in dependency order (same order as test setup)
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "application_events", "interviews", "applications", "candidate_skills", "resumes", "job_skills", "jobs", "users" RESTART IDENTITY CASCADE;'
  );

  // Hash demo password using the same bcryptjs setup as AuthService (saltRounds = 10)
  const demoPassword = "password123";
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  // 1. Create Demo Users
  const recruiter = await prisma.user.create({
    data: {
      email: "recruiter@test.com",
      passwordHash,
      role: Role.RECRUITER,
    },
  });

  const alex = await prisma.user.create({
    data: {
      email: "alex@test.com",
      passwordHash,
      role: Role.CANDIDATE,
    },
  });

  const sam = await prisma.user.create({
    data: {
      email: "sam@test.com",
      passwordHash,
      role: Role.CANDIDATE,
    },
  });

  // 2. Add Manual Skills for Candidates
  const alexSkillNames = [
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "PostgreSQL",
    "DSA",
  ];
  const samSkillNames = ["React", "TypeScript"];

  await prisma.candidateSkill.createMany({
    data: [
      ...alexSkillNames.map((skill) => ({
        candidateId: alex.id,
        skill,
        source: SkillSource.MANUAL,
      })),
      ...samSkillNames.map((skill) => ({
        candidateId: sam.id,
        skill,
        source: SkillSource.MANUAL,
      })),
    ],
  });

  // 3. Create Demo Jobs
  const backendJob = await prisma.job.create({
    data: {
      title: "Backend Developer",
      description:
        "Build and scale REST APIs, database schemas, and background services with TypeScript, Node.js, and PostgreSQL.",
      location: "Chennai",
      status: JobStatus.OPEN,
      recruiterId: recruiter.id,
      skills: {
        create: ["TypeScript", "Node.js", "PostgreSQL", "DSA"].map((skill) => ({
          skill,
          required: true,
        })),
      },
    },
    include: {
      skills: {
        select: { skill: true, required: true },
      },
    },
  });

  const seniorFsdJob = await prisma.job.create({
    data: {
      title: "Senior FSD",
      description:
        "Lead full-stack product development using TypeScript, React, and Next.js App Router.",
      location: "Salem",
      status: JobStatus.CLOSED,
      recruiterId: recruiter.id,
      skills: {
        create: ["TypeScript", "React", "Next.js"].map((skill) => ({
          skill,
          required: true,
        })),
      },
    },
    include: {
      skills: {
        select: { skill: true, required: true },
      },
    },
  });

  // 4. Create Applications using scoreMatch (same scoring function as POST /jobs/:id/apply)
  const alexSkillObjs = alexSkillNames.map((skill) => ({ skill }));
  const samSkillObjs = samSkillNames.map((skill) => ({ skill }));

  const alexBackendScore = scoreMatch(backendJob.skills, alexSkillObjs);
  const samBackendScore = scoreMatch(backendJob.skills, samSkillObjs);
  const alexFsdScore = scoreMatch(seniorFsdJob.skills, alexSkillObjs);

  const alexBackendApp = await prisma.application.create({
    data: {
      jobId: backendJob.id,
      candidateId: alex.id,
      matchScore: alexBackendScore,
      status: ApplicationStatus.SHORTLISTED,
    },
  });

  await prisma.application.create({
    data: {
      jobId: backendJob.id,
      candidateId: sam.id,
      matchScore: samBackendScore,
      status: ApplicationStatus.APPLIED,
    },
  });

  await prisma.application.create({
    data: {
      jobId: seniorFsdJob.id,
      candidateId: alex.id,
      matchScore: alexFsdScore,
      status: ApplicationStatus.REVIEWING,
    },
  });

  // 5. Schedule one future 45-minute interview for Alex on Backend Developer
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setUTCHours(10, 0, 0, 0);

  await prisma.interview.create({
    data: {
      applicationId: alexBackendApp.id,
      scheduledAt: tomorrow,
      durationMinutes: 45,
      location: "https://meet.google.com/demo-ats-interview",
      status: InterviewStatus.SCHEDULED,
    },
  });

  console.log("\n✅ Demo database seeded successfully!");
  console.log(`   - Backend Developer (OPEN): Alex ${alexBackendScore}%, Sam ${samBackendScore}%`);
  console.log(`   - Senior FSD (CLOSED): Alex ${alexFsdScore}%`);
  console.log(`   - Scheduled Interview: Alex on Backend Developer (45m, ${tomorrow.toISOString()})`);
  console.log("\nDemo Login Credentials (password for all accounts: password123):");
  console.log("   - Recruiter: recruiter@test.com");
  console.log("   - Candidate: alex@test.com");
  console.log("   - Candidate: sam@test.com\n");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
