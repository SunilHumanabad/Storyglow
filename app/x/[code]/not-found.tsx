export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-neutral-950 p-6 text-center text-white">
      <h1 className="text-xl font-semibold">This memory could not be found</h1>
      <p className="max-w-sm text-neutral-300">
        Check that the address matches the one on the frame, or scan the frame&apos;s QR code again.
      </p>
    </main>
  );
}
