import AirlockHero from "@/components/ui/airlock-spaceship-hero"

export default function Demo({ onNavigate }: { onNavigate?: (path: string) => void }) {
  return (
    <main className="min-h-screen w-full bg-[#05070d] text-[#f2f4f8]">
      <AirlockHero
        desktopFrameBasePath="/frames/frame_"
        mobileFrameBasePath="/frames-mobile/frame_"
        desktopFrameCount={690}
        mobileFrameCount={518}
        desktopFrameExtension=".jpg"
        mobileFrameExtension=".webp"
        title="THE AIRLOCK OPENS"
        tagline="Next stop: Mars. Welcome to the Space Odyssey."
        skipLabel="Skip intro"
        onNavigate={onNavigate}
      />
      <section className="mx-auto max-w-2xl px-6 py-32">
        <h2 className="text-3xl font-bold tracking-tight">The page starts here</h2>
        <p className="mt-4 text-base leading-relaxed opacity-70">
          Scroll up into the hero and it takes the wheel again at the last frame.
        </p>
      </section>
    </main>
  )
}
