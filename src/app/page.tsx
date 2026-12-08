// Temporary home page: confirms the design tokens are wired up.
// It gets replaced by the real landing page in phase 8.

export default function Home() {
  return (
    <main className="grid-texture-light relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-32 text-center">
      <span className="mb-8 inline-flex items-center gap-2 rounded-full border border-hairline bg-white px-4 py-2 text-sm text-ink-70">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-accent" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        Being built
      </span>

      <h1 className="max-w-[12ch] animate-slide-up text-5xl leading-[1.05] md:text-[88px]">
        Free food, right around the corner.
      </h1>

      <p className="mt-7 max-w-xl animate-slide-up text-lg leading-relaxed text-ink-70 [animation-delay:90ms] md:text-2xl">
        FridgeMap is a live map of free food nearby. Share what you have, or find what you need.
      </p>

      <span
        aria-hidden
        className="absolute left-[8%] top-[22%] animate-float text-5xl [--rot:-12deg]"
      >
        🍞
      </span>
      <span
        aria-hidden
        className="absolute right-[10%] top-[18%] animate-float text-5xl [--rot:8deg] [animation-delay:0.8s]"
      >
        🍲
      </span>
      <span
        aria-hidden
        className="absolute bottom-[20%] left-[12%] animate-float text-5xl [animation-delay:1.4s]"
      >
        🍎
      </span>
      <span
        aria-hidden
        className="absolute bottom-[24%] right-[12%] animate-float text-5xl [--rot:-6deg] [animation-delay:0.3s]"
      >
        🍚
      </span>
    </main>
  );
}
