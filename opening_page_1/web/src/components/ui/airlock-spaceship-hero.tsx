"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

export type AirlockTheme = "vacuum" | "ember" | "ice"
type Palette = { backdrop: string; text: string; muted: string; bar: string }

const PALETTES: Record<AirlockTheme, Palette> = {
  vacuum: { backdrop: "#05070d", text: "#f2f4f8", muted: "rgba(240,244,248,0.72)", bar: "linear-gradient(90deg, rgba(255,255,255,0.45), rgba(255,255,255,0.95))" },
  ember: { backdrop: "#0d0705", text: "#fdf1e7", muted: "rgba(253,241,231,0.72)", bar: "linear-gradient(90deg, rgba(255,176,102,0.45), rgba(255,214,168,0.95))" },
  ice: { backdrop: "#04090f", text: "#eaf4ff", muted: "rgba(234,244,255,0.72)", bar: "linear-gradient(90deg, rgba(120,190,255,0.45), rgba(214,236,255,0.95))" },
}

export interface AirlockHeroProps {
  videoSrc?: string
  posterSrc?: string
  title?: string
  scrollHint?: string
  tagline?: string
  signature?: { name: string; url: string } | false
  scrubDistance?: number
  holdDistance?: number
  theme?: AirlockTheme
  skipLabel?: string
  className?: string
  style?: React.CSSProperties
}

const DEFAULT_VIDEO = "/Merged_film.mp4"
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
const KEY_STEPS: Record<string, number> = { ArrowDown: 140, ArrowUp: -140, PageDown: 700, PageUp: -700, " ": 700, End: Number.MAX_SAFE_INTEGER, Home: Number.MIN_SAFE_INTEGER }
const CHAPTERS: Array<{ max: number; label: string }> = [
  { max: 0.24, label: "01 // ISS AIRLOCK BAY" },
  { max: 0.42, label: "02 // LOW EARTH ORBIT" },
  { max: 0.66, label: "03 // ORBITAL RELAY SATELLITE" },
  { max: 0.85, label: "04 // LUNAR TERMINATOR FLYBY" },
  { max: 1.01, label: "05 // MARS HORIZON APPROACH" },
]
const getChapterLabel = (p: number) => (CHAPTERS.find((c) => p < c.max) ?? CHAPTERS[CHAPTERS.length - 1]).label
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export default function AirlockHero({
  videoSrc = DEFAULT_VIDEO, posterSrc, title = "THE AIRLOCK OPENS",
  scrollHint = "SCROLL", tagline = "Everything you know fits in one half of the frame.",
  signature = false, scrubDistance = 8500, holdDistance = 1200, theme = "vacuum",
  skipLabel = "Skip intro", className, style,
}: AirlockHeroProps) {
  const sectionRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const taglineRef = useRef<HTMLDivElement>(null)
  const chapterRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const releaseRef = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)
  const palette = PALETTES[theme]

  useEffect(() => {
    const video = videoRef.current
    const section = sectionRef.current
    if (!video || !section) return
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    let duration = 0, rafId = 0, target = 0, shown = 0, moved = false
    let seeking = false, queued: number | null = null, locked = false, lockedY = 0
    let touchY = 0, released = false, lastY = 0
    const totalDistance = scrubDistance + holdDistance
    const scrubShare = scrubDistance / totalDistance

    const seekTo = (time: number) => {
      if (seeking) { queued = time; return }
      seeking = true
      video.currentTime = time
    }
    const onSeeked = () => {
      seeking = false
      if (queued !== null) { const time = queued; queued = null; seeking = true; video.currentTime = time }
    }
    const paint = (progress: number) => {
      const videoProgress = clamp(progress / scrubShare, 0, 1)
      if (duration > 0) seekTo(Math.min(videoProgress * duration, duration - 0.04))
      const titleAlpha = 1 - clamp(videoProgress / 0.16, 0, 1)
      const taglineAlpha = clamp((videoProgress - 0.86) / 0.12, 0, 1)
      video.style.transform = `scale(${1 + videoProgress * 0.03})`
      if (scrimRef.current) scrimRef.current.style.opacity = String(Math.max(titleAlpha, taglineAlpha))
      if (titleRef.current) {
        titleRef.current.style.opacity = String(titleAlpha)
        titleRef.current.style.transform = `translateY(${(1 - titleAlpha) * -24}px) scale(${0.96 + titleAlpha * 0.04})`
        titleRef.current.style.filter = `blur(${(1 - titleAlpha) * 10}px)`
      }
      if (hintRef.current) hintRef.current.style.opacity = moved ? "0" : "1"
      if (taglineRef.current) {
        taglineRef.current.style.opacity = String(taglineAlpha)
        taglineRef.current.style.transform = `translateY(${(1 - taglineAlpha) * 20}px) scale(${0.97 + taglineAlpha * 0.03})`
        taglineRef.current.style.filter = `blur(${(1 - taglineAlpha) * 8}px)`
      }
      if (chapterRef.current) {
        const chapterLabel = getChapterLabel(videoProgress)
        if (chapterRef.current.textContent !== chapterLabel) chapterRef.current.textContent = chapterLabel
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`
    }
    const engageLock = () => {
      if (locked) return
      locked = true; released = false; lockedY = window.scrollY
      Object.assign(document.body.style, { position: "fixed", top: `-${lockedY}px`, left: "0", right: "0", width: "100%" })
    }
    const releaseLock = () => {
      if (!locked) return
      locked = false
      const y = lockedY
      Object.assign(document.body.style, { position: "", top: "", left: "", right: "", width: "" })
      window.scrollTo(0, y); released = true; lastY = y
    }
    const consume = (deltaY: number) => {
      if (!locked) return false
      if (target >= 1 && shown > 0.98 && deltaY > 0) { releaseLock(); return false }
      target = clamp(target + deltaY / totalDistance, 0, 1)
      if (target > 0.001) moved = true
      return true
    }
    const onWheel = (event: WheelEvent) => { if (consume(event.deltaY)) event.preventDefault() }
    const onTouchStart = (event: TouchEvent) => { touchY = event.touches[0]?.clientY ?? 0 }
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY ?? touchY
      const deltaY = touchY - y
      touchY = y
      if (consume(deltaY)) event.preventDefault()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const step = KEY_STEPS[event.key]
      if (step !== undefined && consume(step)) event.preventDefault()
    }
    const onScroll = () => {
      if (locked || !released) return
      const y = window.scrollY
      const climbing = y < lastY
      lastY = y
      if (climbing && y <= section.offsetTop) { target = shown = 1; paint(1); engageLock() }
    }
    const onLoadedData = () => {
      duration = video.duration || 0
      setReady(true)
      if (reduceMotion) { target = shown = 1; moved = true; paint(1) }
    }
    video.addEventListener("loadeddata", onLoadedData)
    video.addEventListener("seeked", onSeeked)
    if (!reduceMotion) {
      if (window.scrollY <= section.offsetTop + 1) engageLock()
      window.addEventListener("wheel", onWheel, { passive: false })
      window.addEventListener("touchstart", onTouchStart, { passive: true })
      window.addEventListener("touchmove", onTouchMove, { passive: false })
      window.addEventListener("keydown", onKeyDown)
      window.addEventListener("scroll", onScroll, { passive: true })
      const frame = () => { shown += (target - shown) * 0.18; paint(shown); rafId = requestAnimationFrame(frame) }
      rafId = requestAnimationFrame(frame)
    }
    releaseRef.current = () => { target = shown = 1; moved = true; paint(1); releaseLock() }
    return () => {
      video.removeEventListener("loadeddata", onLoadedData); video.removeEventListener("seeked", onSeeked)
      window.removeEventListener("wheel", onWheel); window.removeEventListener("touchstart", onTouchStart)
      window.removeEventListener("touchmove", onTouchMove); window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("scroll", onScroll); cancelAnimationFrame(rafId); releaseLock()
    }
  }, [holdDistance, scrubDistance])

  return (
    <div ref={sectionRef} className={cn("relative h-[100dvh] w-full overflow-hidden", className)} style={{ background: palette.backdrop, ...style }}>
      <video ref={videoRef} src={videoSrc} poster={posterSrc} muted playsInline preload="auto" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" style={{ opacity: ready ? 1 : 0, transformOrigin: "center center", willChange: "transform", transition: "opacity 0.6s ease" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,7,13,0.38), rgba(5,7,13,0) 30%, rgba(5,7,13,0.15) 70%, rgba(5,7,13,0.58))" }} />
      <div ref={scrimRef} className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 62% 44% at 50% 50%, rgba(5,7,13,0.68), rgba(5,7,13,0) 72%)" }} />
      <div ref={titleRef} className="pointer-events-none absolute inset-0 flex items-center justify-center px-[6%] text-center">
        <h1 className="inline-block font-extrabold leading-none tracking-[-0.02em]" style={{ fontFamily: SANS, fontSize: "clamp(30px, 7vw, 96px)", color: palette.text, textShadow: "0 4px 30px rgba(0,0,0,0.55)", willChange: "transform, filter, opacity" }}>{title}</h1>
      </div>
      {tagline ? <div ref={taglineRef} className="pointer-events-none absolute inset-0 flex items-center justify-center px-[8%] text-center opacity-0"><p className="font-bold tracking-[-0.01em]" style={{ fontFamily: SANS, fontSize: "clamp(20px, 3.4vw, 40px)", lineHeight: 1.2, color: palette.text, textShadow: "0 4px 24px rgba(0,0,0,0.6)" }}>{tagline}</p></div> : null}
      <div ref={hintRef} className="pointer-events-none absolute bottom-[clamp(20px,6vh,48px)] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 transition-opacity duration-[400ms]" style={{ color: palette.muted, fontFamily: SANS, fontSize: "clamp(10px, 1.4vw, 12px)", fontWeight: 600, letterSpacing: "0.3em" }}>
        <span>{scrollHint}</span><ArrowDown aria-hidden="true" size={18} strokeWidth={1.5} className="animate-bounce" />
      </div>
      <button type="button" onClick={() => releaseRef.current()} className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ fontFamily: SANS, color: palette.text, background: "rgba(5,7,13,0.7)", letterSpacing: "0.08em" }}>{skipLabel}</button>
      <div ref={chapterRef} aria-live="off" className="pointer-events-none absolute bottom-[clamp(14px,2.5vw,24px)] left-[clamp(14px,2.5vw,28px)] z-[2] tracking-[0.18em]" style={{ fontFamily: MONO, fontSize: "clamp(10px, 1.1vw, 12px)", color: palette.muted, textShadow: "0 2px 12px rgba(0,0,0,0.75)" }}>01 // ISS AIRLOCK BAY</div>
      <div className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: "rgba(255,255,255,0.12)" }}><div ref={barRef} className="h-full w-full origin-left" style={{ background: palette.bar, transform: "scaleX(0)" }} /></div>
      {signature ? <span className="absolute bottom-[clamp(10px,2vw,18px)] right-[clamp(12px,2.5vw,24px)] z-[2] font-medium" style={{ fontFamily: SANS, fontSize: "clamp(11px, 1.4vw, 13px)", color: palette.muted }}>by <a href={signature.url} target="_blank" rel="noopener noreferrer" className="no-underline" style={{ color: "inherit" }}>{signature.name}</a></span> : null}
    </div>
  )
}
