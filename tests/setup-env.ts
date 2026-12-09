// Runs before each test file: a fresh SQLite file per file, so tests never share or keep data.
// A file, not ":memory:": the libSQL client opens a new connection for each transaction, and an in-memory database would be empty there.
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

process.env.DATABASE_URL = `file:${join(tmpdir(), `storyglow-test-${randomUUID()}.db`)}`;
process.env.BETTER_AUTH_SECRET = "test-secret-at-least-32-characters-long";
