import type { Metadata } from "next";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in · Storyglow" };

export default function Page() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-neutral-950 p-6 text-white">
      <AuthForm mode="login" />
    </main>
  );
}
