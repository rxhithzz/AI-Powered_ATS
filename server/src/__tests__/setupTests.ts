import { prisma } from "../lib/prisma";
import { aiService } from "../services/ai.service";

function assertTestDatabaseUrl(urlString: string | undefined): string {
  if (!urlString) {
    throw new Error("DATABASE_URL_TEST is missing; refusing to truncate.");
  }

  let dbName = "";
  try {
    dbName = new URL(urlString).pathname.replace(/^\/+/, "");
  } catch {
    throw new Error("Invalid test database URL; refusing to truncate.");
  }

  if (!dbName || !dbName.endsWith("_test")) {
    throw new Error(
      `Refusing to truncate non-test database "${dbName}". Database name must end in "_test".`
    );
  }

  return dbName;
}

export async function resetDatabase(): Promise<void> {
  // 1. Parse and verify the configured URL database name ends in "_test"
  const expectedDbName = assertTestDatabaseUrl(process.env.DATABASE_URL_TEST);
  assertTestDatabaseUrl(process.env.DATABASE_URL);

  // 2. Verify the actual connected PostgreSQL database name ends in "_test"
  const rows = await prisma.$queryRaw<Array<{ current_database: string }>>`SELECT current_database()`;
  const connectedDbName = rows[0]?.current_database || "";

  if (!connectedDbName.endsWith("_test") || connectedDbName !== expectedDbName) {
    throw new Error(
      `Refusing to truncate! Connected to "${connectedDbName}", expected test database "${expectedDbName}".`
    );
  }

  // Truncate tables in dependency order (child tables first, parent tables last)
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "interviews", "application_events", "applications", "candidate_skills", "resumes", "job_skills", "jobs", "users" RESTART IDENTITY CASCADE;'
  );
}

beforeAll(async () => {
  await resetDatabase();
  const rows = await prisma.$queryRaw<Array<{ current_database: string }>>`SELECT current_database()`;
  console.log(`Connected test database: ${rows[0]?.current_database}`);
});

beforeEach(() => {
  // Mock AIService.extractSkills so tests never call Gemini
  jest.spyOn(aiService, "extractSkills").mockResolvedValue({
    skills: ["TypeScript", "Node.js", "PostgreSQL"],
    yearsExperience: 3,
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});
