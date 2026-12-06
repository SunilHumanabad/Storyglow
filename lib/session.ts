import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type User = { id: string; name: string; email: string };

/** The logged-in creator, or a redirect to the login page. Reads the request, so call it inside a Suspense boundary. */
export async function getCurrentUser(): Promise<User> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const { id, name, email } = session.user;
  return { id, name, email };
}
