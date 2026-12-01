import { useState } from "react"
import { ArrowLeft, Cpu, Download, Gauge, Radar, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

interface BotLayerSpec {
  id: string
  code: string
  name: string
  hardware: string
  summary: string
  restY: number
  explodedY: number
}

const BOT_LAYERS: BotLayerSpec[] = [
  {
    id: "brain",
    code: "01 // BRAIN",
    name: "Top Cover & Compute",
    hardware: "Arduino Uno R3 + HC-05 Module",
    summary: "Real-time PID error correction & live Bluetooth telemetry.",
    restY: -36,
    explodedY: -120,
  },
  {
    id: "sensors",
    code: "02 // SENSORS",
    name: "Optical & Sonar Array",
    hardware: "5-Channel IR Array + HC-SR04",
    summary: "Sub-millimeter line edge detection & forward obstacle sonar.",
    restY: -12,
    explodedY: -40,
  },
  {
    id: "drive",
    code: "03 // DRIVE",
    name: "Motor Control Board",
    hardware: "L298N Dual H-Bridge + 2S LiPo",
    summary: "High-frequency PWM differential wheel speed control.",
    restY: 12,
    explodedY: 40,
  },
  {
    id: "chassis",
    code: "04 // CHASSIS",
    name: "Aerodynamic Base Chassis",
    hardware: "Dual N20 / BO Geared Motors",
    summary: "Low-CG matte-white frame with precision caster balance.",
    restY: 36,
    explodedY: 120,
  },
]

export interface LunarLineFollowerProps {
  onNavigate?: (path: string) => void
}

export default function LunarLineFollower({ onNavigate }: LunarLineFollowerProps) {
  const [isExploded, setIsExploded] = useState(false)
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null)
  const [registered, setRegistered] = useState(false)

  const handleBack = () => {
    if (onNavigate) {
      onNavigate("/")
    } else {
      window.history.pushState({}, "", "/")
      window.dispatchEvent(new PopStateEvent("popstate"))
    }
  }

  const handleDownloadSpecs = () => {
    const specText = [
      "TECH COUNCIL VIT // LUNAR ARENA EVENT 01",
      "EVENT: Precision Line-Following Bot Race",
      "------------------------------------------",
      "Track Surface: Matte-black arena floor with 25mm high-contrast white line",
      "Course Challenges:",
      "  - Sharp 90-degree orthogonal turns",
      "  - High-speed sinusoidal S-curves",
      "  - 120mm broken-line gap recovery segments",
      "  - Autonomous ultrasonic obstacle stop zone (150mm threshold)",
      "Bot Constraints:",
      "  - Max footprint: 220mm x 220mm x 180mm",
      "  - Autonomous onboard compute only (no external RC)",
      "  - Max battery: 3S LiPo (12.6V)",
    ].join("\n")
    const blob = new Blob([specText], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "lunar-line-follower-track-specs.txt"
    a.click()
    URL.revokeObjectURL(url)
  }

  const expanded = isExploded || activeLayerId !== null

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] text-slate-900 selection:bg-amber-200 selection:text-slate-900">
      {/* Subtle studio grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          backgroundImage:
            "radial-gradient(#cbd5e1 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Top Navigation Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-slate-700 shadow-sm backdrop-blur-md transition hover:border-slate-300 hover:bg-white hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          BACK TO ORBITAL FLIGHT
        </button>

        <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-50 px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.16em] text-amber-700 sm:inline-flex">
          <Sparkles className="h-3 w-3" />
          LUNAR ROVER EASTER EGG UNLOCKED
        </span>
      </header>

      {/* Main Split Showcase */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-5 pb-20 pt-4 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:py-10">
        {/* Left Column: Event Details & Race Format */}
        <section className="space-y-6 lg:col-span-5">
          <div className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.18em] text-slate-600 shadow-sm">
            TECH COUNCIL VIT // LUNAR ARENA EVENT 01
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.06]">
            Precision line-following at lunar speed.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600">
            Engineer an autonomous rover built to conquer the Lunar Terminator Arena. Navigate sharp
            90° orthogonal turns, high-velocity sinusoidal curves, broken-line gap recovery, and
            autonomous sonar obstacle stops—where millisecond PID tuning separates podium contenders
            from the pack.
          </p>

          {/* 3 Compact Metric Pills */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
              <Gauge className="h-3.5 w-3.5 text-amber-600" />
              Track Accuracy Scoring
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
              <Cpu className="h-3.5 w-3.5 text-amber-600" />
              PID &amp; Sensor Calibration
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
              <Radar className="h-3.5 w-3.5 text-amber-600" />
              Autonomous Run
            </span>
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRegistered(true)}
              className="inline-flex items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-950/15 transition hover:bg-slate-800 active:scale-[0.99]"
            >
              {registered ? "Bot Slot Reserved ✓" : "Register Your Bot"}
            </button>

            <button
              type="button"
              onClick={handleDownloadSpecs}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              Download Track Specs
            </button>
          </div>

          {registered && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-50/90 px-4 py-2.5 font-mono text-xs text-amber-800">
              TELEMETRY LOGGED // Team slot queued for Lunar Arena qualifiers. Bring your bot to Tech Council Pit Bay 01.
            </p>
          )}
        </section>

        {/* Right Column: Interactive Isometric Exploded-View White Bot */}
        <section className="lg:col-span-7">
          <div
            onMouseEnter={() => setIsExploded(true)}
            onMouseLeave={() => {
              setIsExploded(false)
              setActiveLayerId(null)
            }}
            onClick={() => setIsExploded((prev) => !prev)}
            className="relative flex min-h-[460px] cursor-pointer flex-col items-center justify-center rounded-3xl border border-slate-200/90 bg-white/90 p-5 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.1)] backdrop-blur-sm sm:min-h-[540px] sm:p-8"
          >
            {/* Interaction Hint */}
            <div className="mb-3 flex w-full items-center justify-between font-mono text-[10px] tracking-[0.16em] text-slate-400">
              <span>ISOMETRIC ASSEMBLY // 4-LAYER STACK</span>
              <span className="text-amber-600">
                {expanded ? "EXPLODED VIEW ACTIVE" : "HOVER OR TAP TO EXPLODE"}
              </span>
            </div>

            {/* Isometric 4-Layer SVG Assembly */}
            <div className="relative flex h-[320px] w-full max-w-[380px] items-center justify-center sm:h-[360px]">
              {/* Soft studio floor shadow */}
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute bottom-5 h-12 w-56 rounded-full bg-slate-900/10 blur-xl transition-all duration-500",
                  expanded ? "scale-110 opacity-70" : "scale-95 opacity-95",
                )}
              />

              {/* Layer 4 (Bottom): Aerodynamic Base Chassis */}
              <div
                className="pointer-events-none absolute transition-transform duration-500 ease-out"
                style={{
                  zIndex: 10,
                  transform: `translateY(${expanded ? BOT_LAYERS[3].explodedY : BOT_LAYERS[3].restY}px)`,
                }}
              >
                <IsometricLayerChassis active={activeLayerId === "chassis" || expanded} highlight={activeLayerId === "chassis"} />
              </div>

              {/* Layer 3: Motor Control Board */}
              <div
                className="pointer-events-none absolute transition-transform duration-500 ease-out"
                style={{
                  zIndex: 20,
                  transform: `translateY(${expanded ? BOT_LAYERS[2].explodedY : BOT_LAYERS[2].restY}px)`,
                }}
              >
                <IsometricLayerDrive active={activeLayerId === "drive" || expanded} highlight={activeLayerId === "drive"} />
              </div>

              {/* Layer 2: Optical & Sonar Array */}
              <div
                className="pointer-events-none absolute transition-transform duration-500 ease-out"
                style={{
                  zIndex: 30,
                  transform: `translateY(${expanded ? BOT_LAYERS[1].explodedY : BOT_LAYERS[1].restY}px)`,
                }}
              >
                <IsometricLayerSensors active={activeLayerId === "sensors" || expanded} highlight={activeLayerId === "sensors"} />
              </div>

              {/* Layer 1 (Top): Top Cover & Compute */}
              <div
                className="pointer-events-none absolute transition-transform duration-500 ease-out"
                style={{
                  zIndex: 40,
                  transform: `translateY(${expanded ? BOT_LAYERS[0].explodedY : BOT_LAYERS[0].restY}px)`,
                }}
              >
                <IsometricLayerBrain active={activeLayerId === "brain" || expanded} highlight={activeLayerId === "brain"} />
              </div>
            </div>

            {/* 4 Interactive Callout Cards */}
            <div className="mt-4 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              {BOT_LAYERS.map((layer) => {
                const isActive = activeLayerId === layer.id
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onMouseEnter={() => {
                      setIsExploded(true)
                      setActiveLayerId(layer.id)
                    }}
                    onMouseLeave={() => setActiveLayerId(null)}
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsExploded(true)
                      setActiveLayerId((cur) => (cur === layer.id ? null : layer.id))
                    }}
                    className={cn(
                      "group relative rounded-xl border p-3 text-left transition-all duration-200",
                      isActive
                        ? "border-amber-500/70 bg-amber-50/70 shadow-md shadow-amber-500/10"
                        : "border-slate-200 bg-slate-50/70 hover:border-amber-400/60 hover:bg-white",
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-amber-700">
                        {layer.code}
                      </span>
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full transition-colors",
                          isActive ? "bg-amber-500 shadow-[0_0_8px_#f59e0b]" : "bg-slate-300 group-hover:bg-amber-400",
                        )}
                      />
                    </div>
                    <p className="text-xs font-bold text-slate-900">{layer.name}</p>
                    <p className="font-mono text-[10px] font-medium text-slate-500">{layer.hardware}</p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">{layer.summary}</p>
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

/* ─── Isometric SVG Layers (Matte-White Hardware + Amber Circuit Traces) ──── */

function IsometricLayerBrain({ active, highlight }: { active: boolean; highlight: boolean }) {
  const trace = highlight ? "#f59e0b" : active ? "#fbbf24" : "#cbd5e1"
  return (
    <svg width="260" height="150" viewBox="0 0 260 150" className="drop-shadow-[0_10px_18px_rgba(15,23,42,0.12)]">
      {/* Matte-white top shell */}
      <polygon points="130,22 226,68 130,114 34,68" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <polygon points="34,68 130,114 130,124 34,78" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
      <polygon points="226,68 130,114 130,124 226,78" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
      {/* Arduino Uno R3 silhouette */}
      <polygon points="130,40 184,66 130,92 76,66" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
      {/* MCU chip + HC-05 Bluetooth module */}
      <polygon points="122,58 144,68 122,79 100,68" fill="#334155" />
      <polygon points="154,55 170,63 154,71 138,63" fill="#475569" stroke={trace} strokeWidth="1" />
      {/* Glowing amber-orange circuit traces */}
      <polyline points="90,68 112,78 130,70 152,80" fill="none" stroke={trace} strokeWidth={highlight ? 2.4 : 1.5} strokeLinecap="round" />
      <circle cx="152" cy="80" r="2.6" fill={trace} />
    </svg>
  )
}

function IsometricLayerSensors({ active, highlight }: { active: boolean; highlight: boolean }) {
  const trace = highlight ? "#f59e0b" : active ? "#fbbf24" : "#cbd5e1"
  return (
    <svg width="260" height="150" viewBox="0 0 260 150" className="drop-shadow-[0_10px_18px_rgba(15,23,42,0.12)]">
      {/* Sensor PCB wing */}
      <polygon points="130,26 222,70 130,114 38,70" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
      <polygon points="38,70 130,114 130,122 38,78" fill="#e2e8f0" />
      <polygon points="222,70 130,114 130,122 222,78" fill="#f1f5f9" />
      {/* 5-Channel IR array along leading edge */}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={102 + i * 14} cy={89 + (i - 2) * 3} r="2.8" fill="#1e293b" stroke={trace} strokeWidth="1.2" />
      ))}
      {/* HC-SR04 Ultrasonic dual transducers */}
      <circle cx="164" cy="54" r="6" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
      <circle cx="180" cy="62" r="6" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />
      <polyline points="102,89 130,74 168,58" fill="none" stroke={trace} strokeWidth={highlight ? 2.4 : 1.5} strokeLinecap="round" />
    </svg>
  )
}

function IsometricLayerDrive({ active, highlight }: { active: boolean; highlight: boolean }) {
  const trace = highlight ? "#f59e0b" : active ? "#fbbf24" : "#cbd5e1"
  return (
    <svg width="260" height="150" viewBox="0 0 260 150" className="drop-shadow-[0_10px_18px_rgba(15,23,42,0.12)]">
      {/* Motor control mid-deck */}
      <polygon points="130,26 222,70 130,114 38,70" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <polygon points="38,70 130,114 130,122 38,78" fill="#e2e8f0" />
      <polygon points="222,70 130,114 130,122 222,78" fill="#f1f5f9" />
      {/* L298N Dual H-Bridge + heatsink */}
      <polygon points="118,52 148,66 130,75 100,61" fill="#334155" />
      {/* 2S LiPo Battery Pack */}
      <polygon points="154,64 186,79 166,89 134,74" fill="#475569" stroke={trace} strokeWidth="1" />
      <polyline points="108,65 130,75 162,76" fill="none" stroke={trace} strokeWidth={highlight ? 2.4 : 1.5} strokeLinecap="round" />
      <circle cx="162" cy="76" r="2.6" fill={trace} />
    </svg>
  )
}

function IsometricLayerChassis({ active, highlight }: { active: boolean; highlight: boolean }) {
  const trace = highlight ? "#f59e0b" : active ? "#fbbf24" : "#cbd5e1"
  return (
    <svg width="260" height="150" viewBox="0 0 260 150" className="drop-shadow-[0_12px_20px_rgba(15,23,42,0.16)]">
      {/* Matte-white base chassis */}
      <polygon points="130,26 228,72 130,118 32,72" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <polygon points="32,72 130,118 130,128 32,82" fill="#cbd5e1" />
      <polygon points="228,72 130,118 130,128 228,82" fill="#e2e8f0" />
      {/* Left & Right wheels */}
      <ellipse cx="64" cy="94" rx="14" ry="8" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
      <ellipse cx="196" cy="94" rx="14" ry="8" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
      {/* N20 Geared Motors */}
      <polygon points="84,74 114,88 106,92 76,78" fill="#64748b" />
      <polygon points="176,74 146,88 154,92 184,78" fill="#64748b" />
      {/* Precision caster */}
      <circle cx="130" cy="108" r="4.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
      <polyline points="88,79 130,96 172,79" fill="none" stroke={trace} strokeWidth={highlight ? 2.4 : 1.5} strokeLinecap="round" />
    </svg>
  )
}
