import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it } from "vitest";
import { auth } from "../../lib/auth";
import { db } from "../../lib/db";
import { account, user } from "../../lib/db/schema";
import { proxy } from "../../proxy";
import { migrateTestDb } from "../db/migrate";

beforeAll(migrateTestDb);

const ORIGIN = "http://localhost:3000";
let nextIp = 1;
/** A browser request to the auth route, as the sign-up and login forms send it; each call gets its own address unless one is given. */
const post = (path: string, body: object, ip = `203.0.113.${nextIp++}`) =>
  auth.handler(
    new Request(`${ORIGIN}/api/auth${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );
const signUp = (email: string, password = "correct horse battery") => post("/sign-up/email", { name: "Asha", email, password });

describe("creator accounts", () => {
  it("stores only a salted hash of the password", async () => {
    expect((await signUp("asha@example.com")).status).toBe(200);
    const [row] = await db.select().from(user).where(eq(user.email, "asha@example.com"));
    const [login] = await db.select().from(account).where(eq(account.userId, row.id));
    expect(login.password).not.toContain("correct horse battery");
    expect(login.password).toMatch(/^[0-9a-f]+:[0-9a-f]+$/); // salt:key
  });

  it("logs in with the right password, and answers a wrong password exactly like an unknown email", async () => {
    await signUp("ravi@example.com");
    const ok = await post("/sign-in/email", { email: "ravi@example.com", password: "correct horse battery" });
    expect(ok.status).toBe(200);
    expect(ok.headers.get("set-cookie")).toContain("better-auth.session_token=");

    const wrong = await post("/sign-in/email", { email: "ravi@example.com", password: "wrong password!" });
    const unknown = await post("/sign-in/email", { email: "nobody@example.com", password: "wrong password!" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(wrong.status);
    expect(await unknown.json()).toEqual(await wrong.json());
  });

  it("refuses a second account with the same email", async () => {
    await signUp("mira@example.com");
    const again = await signUp("mira@example.com", "another password");
    expect(again.ok).toBe(false);
    expect(await db.select().from(user).where(eq(user.email, "mira@example.com"))).toHaveLength(1);
  });

  it("refuses the login attempt after the limit from one address within a minute", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await post("/sign-in/email", { email: "x@example.com", password: "guess " + i }, "198.51.100.7")).status);
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses[5]).toBe(429);
  });

  it("trusts only this app's own addresses, not another storyglow-* site on Vercel", async () => {
    const other = "https://storyglow-other.vercel.app";
    const login = await auth.handler(
      new Request(`${ORIGIN}/api/auth/sign-in/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: other, "x-forwarded-for": "203.0.113.250" },
        body: JSON.stringify({ email: "x@example.com", password: "whatever1" }),
      }),
    );
    expect(login.status).toBe(403);
    const redirect = await auth.handler(new Request(`${ORIGIN}/api/auth/reset-password/x?callbackURL=${other}/`));
    expect(redirect.headers.get("location") ?? "").not.toContain(other);
  });

  it("sends a visitor without a session cookie from the studio to the login page", () => {
    const res = proxy(new NextRequest(`${ORIGIN}/studio/abc`));
    expect(res.headers.get("location")).toBe(`${ORIGIN}/login`);
    const withCookie = proxy(new NextRequest(`${ORIGIN}/studio/abc`, { headers: { cookie: "better-auth.session_token=t" } }));
    expect(withCookie.headers.get("location")).toBeNull();
  });
});
