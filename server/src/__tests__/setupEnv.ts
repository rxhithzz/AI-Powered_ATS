import path from "path";
import dotenv from "dotenv";

// Load .env from /server before any application modules import env.ts or prisma.ts
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const testDbUrl = process.env.DATABASE_URL_TEST;

if (!testDbUrl) {
  throw new Error("DATABASE_URL_TEST is required in server/.env to run tests. Never falling back to DATABASE_URL.");
}

let parsedDbName = "";
try {
  const parsed = new URL(testDbUrl);
  parsedDbName = parsed.pathname.replace(/^\/+/, "");
} catch {
  throw new Error("DATABASE_URL_TEST is not a valid connection URL.");
}

if (!parsedDbName || !parsedDbName.endsWith("_test")) {
  throw new Error(
    `Refusing to run tests: DATABASE_URL_TEST database name "${parsedDbName}" must end in "_test".`
  );
}

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = testDbUrl;
