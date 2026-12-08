/** What a frame's QR code opens before its creator publishes the experience. */
export function NotPublished() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-neutral-950 p-6 text-center text-white">
      <h1 className="text-xl font-semibold">This memory isn&apos;t ready yet</h1>
      <p className="max-w-sm text-neutral-300">Its creator hasn&apos;t published it. Scan the frame again once they have.</p>
    </main>
  );
}
