"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Props = { mode: "login" | "signup" };

function errorText(error: { status: number; code?: string }, signup: boolean) {
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
  if (error.code?.startsWith("USER_ALREADY_EXISTS")) return "An account with this email already exists. Log in instead.";
  if (error.code === "PASSWORD_TOO_SHORT") return "Use a password of at least 8 characters.";
  if (!signup && error.status === 401) return "That email and password don't match an account.";
  return "Something went wrong. Try again.";
}

/** The login and sign-up forms. They post through the auth client, so every attempt is rate-limited. */
export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const { error } = signup
      ? await authClient.signUp.email({ name: String(form.get("name")), email, password })
      : await authClient.signIn.email({ email, password });
    setBusy(false);
    if (!error) return router.push("/studio");
    setError(errorText(error, signup));
  }

  const field = "w-full rounded-lg border border-white/20 bg-neutral-900 px-3 py-3 text-white";
  return (
    <form
      // Not `action`: React clears a form whose action finishes, and a wrong password shouldn't empty the email.
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
      className="w-full max-w-sm space-y-4"
    >
      <h1 className="text-xl font-semibold">{signup ? "Create your Storyglow account" : "Log in to Storyglow"}</h1>
      {signup && (
        <label className="block space-y-1">
          <span className="text-sm text-neutral-300">Your name</span>
          <input name="name" required autoComplete="name" className={field} />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Email</span>
        <input name="email" type="email" required autoComplete="email" className={field} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Password{signup && " (at least 8 characters)"}</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={signup ? "new-password" : "current-password"}
          className={field}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
      <button disabled={busy} className="w-full rounded-lg bg-white py-3 font-semibold text-black disabled:opacity-60">
        {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
      </button>
      <p className="text-center text-sm text-neutral-300">
        {signup ? "Already have an account? " : "New to Storyglow? "}
        <Link className="underline" href={signup ? "/login" : "/signup"}>
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
