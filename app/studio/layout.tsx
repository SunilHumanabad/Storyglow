import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";
import { signOut } from "../(auth)/actions";

export default function StudioLayout({ children }: LayoutProps<"/studio">) {
  return (
    <div className="flex flex-1 flex-col bg-neutral-950 text-white print:bg-white">
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 print:hidden">
        <Link href="/studio" className="font-semibold">
          Storyglow studio
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <Suspense>
            <CreatorName />
          </Suspense>
          <form action={signOut}>
            <button className="rounded-lg border border-white/30 px-3 py-2">Log out</button>
          </form>
        </div>
      </header>
      {children}
    </div>
  );
}

async function CreatorName() {
  const { name } = await getCurrentUser();
  return <span className="text-neutral-300">{name}</span>;
}
