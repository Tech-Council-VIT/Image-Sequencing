"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

// ─── Types & Constants ────────────────────────────────────────────────────────

export type AirlockTheme = "vacuum" | "ember" | "ice"
type Palette = { backdrop: string; text: string; muted: string; bar: string }

const PALETTES: Record<AirlockTheme, Palette> = {
  vacuum: { backdrop: "#05070d", text: "#f2f4f8", muted: "rgba(240,244,248,0.72)", bar: "linear-gradient(90deg, rgba(255,255,255,0.45), rgba(255,255,255,0.95))" },
  ember:  { backdrop: "#0d0705", text: "#fdf1e7", muted: "rgba(253,241,231,0.72)", bar: "linear-gradient(90deg, rgba(255,176,102,0.45), rgba(255,214,168,0.95))" },
  ice:    { backdrop: "#04090f", text: "#eaf4ff", muted: "rgba(234,244,255,0.72)", bar: "linear-gradient(90deg, rgba(120,190,255,0.45), rgba(214,236,255,0.95))" },
}

export interface AirlockHeroProps {
  desktopFrameBasePath?: string
  mobileFrameBasePath?: string
  mobileLandFrameBasePath?: string
  desktopFrameCount?: number
  mobileFrameCount?: number
  desktopFrameExtension?: string
  mobileFrameExtension?: string
  title?: string
  scrollHint?: string
  tagline?: string
  signature?: { name: string; url: string } | false
  scrubDistance?: number
  holdDistance?: number
  theme?: AirlockTheme
  skipLabel?: string
  onNavigate?: (path: string) => void
  className?: string
  style?: React.CSSProperties
}

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
const KEY_STEPS: Record<string, number> = {
  ArrowDown: 140, ArrowUp: -140, PageDown: 700, PageUp: -700, " ": 700,
  End: Number.MAX_SAFE_INTEGER, Home: Number.MIN_SAFE_INTEGER,
}
const CHAPTERS: Array<{ max: number; label: string }> = [
  { max: 0.11, label: "01 // AIRLOCK DEPRESSURIZATION" },
  { max: 0.18, label: "02 // LOW EARTH ORBIT EVA" },
  { max: 0.34, label: "03 // CHANDRAYAAN-3 ORBITAL RELAY" },
  { max: 0.46, label: "04 // LUNAR TERMINATOR FLYBY" },
  { max: 0.56, label: "05 // MARS HORIZON APPROACH" },
  { max: 0.69, label: "06 // JOVIAN ATMOSPHERE & IMPACT" },
  { max: 0.80, label: "07 // SATURN RING PLANE" },
  { max: 0.90, label: "08 // URANUS ICE GIANT ORBIT" },
  { max: 1.01, label: "09 // NEPTUNE DEEP SPACE FRONTIER" },
]
const getChapterLabel = (p: number) =>
  (CHAPTERS.find((c) => p < c.max) ?? CHAPTERS[CHAPTERS.length - 1]).label
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
type FrameSource = ImageBitmap | HTMLImageElement

// ─── Space Hotspots ──────────────────────────────────────────────────────────

const DEBUG_HOTSPOT_COORDS = false

export interface HotspotKeyframe {
  progress: number
  x: number
  y: number
  radius: number
}

export interface SpaceHotspot {
  id: string
  badge: string
  title: string
  features: Array<{ label: string; detail: string }>
  story: string
  startProgress: number
  endProgress: number
  keyframes: HotspotKeyframe[]
  portraitKeyframes?: HotspotKeyframe[]
}

export const SPACE_HOTSPOTS: SpaceHotspot[] = [
  {
    id: "chandrayaan",
    badge: "ISRO LUNAR RELAY // 384,400 KM",
    title: "CHANDRAYAAN-3",
    features: [
      { label: "South Pole Soft Landing", detail: "First spacecraft to touch down at 69.37°S near the lunar south pole." },
      { label: "Vikram & Pragyan Spectrometers", detail: "LIBS & APXS payloads for in-situ lunar surface elemental analysis." },
      { label: "Shiv Shakti Point Thermal & Sulfur Data", detail: "Confirmed surface sulfur, sparse plasma, and sharp subsurface thermal gradients." },
    ],
    story:
      "Launched aboard LVM3-M4 from Sriharikota, Chandrayaan-3 traversed 384,400 km to execute a precision autonomous landing on August 23, 2023—showcasing frugal, high-precision deep-space engineering.",
    startProgress: 0.18,
    endProgress: 0.33,
    keyframes: [
      { progress: 0.18, x: 0.82, y: 0.46, radius: 0.06 },
      { progress: 0.23, x: 0.80, y: 0.44, radius: 0.065 },
      { progress: 0.28, x: 0.78, y: 0.43, radius: 0.065 },
      { progress: 0.33, x: 0.76, y: 0.42, radius: 0.06 },
    ],
    portraitKeyframes: [
      { progress: 0.18, x: 0.70, y: 0.48, radius: 0.07 },
      { progress: 0.23, x: 0.68, y: 0.46, radius: 0.075 },
      { progress: 0.28, x: 0.66, y: 0.45, radius: 0.075 },
      { progress: 0.33, x: 0.64, y: 0.44, radius: 0.07 },
    ],
  },
]

const interpolateHotspot = (
  hotspot: SpaceHotspot,
  vp: number,
  usePortrait = false,
): { x: number; y: number; radius: number } | null => {
  const kf = usePortrait && hotspot.portraitKeyframes?.length ? hotspot.portraitKeyframes : hotspot.keyframes
  if (vp < hotspot.startProgress || vp > hotspot.endProgress || kf.length === 0) return null
  if (vp <= kf[0].progress) return { x: kf[0].x, y: kf[0].y, radius: kf[0].radius }
  const last = kf[kf.length - 1]
  if (vp >= last.progress) return { x: last.x, y: last.y, radius: last.radius }
  for (let i = 0; i < kf.length - 1; i++) {
    const a = kf[i], b = kf[i + 1]
    if (vp >= a.progress && vp <= b.progress) {
      const t = (vp - a.progress) / Math.max(0.0001, b.progress - a.progress)
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        radius: a.radius + (b.radius - a.radius) * t,
      }
    }
  }
  return null
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const checkTouchDevice = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(pointer: coarse)").matches ||
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0)

const checkPortrait = () =>
  typeof window !== "undefined" &&
  window.innerHeight > window.innerWidth

const closeFrame = (f: FrameSource | null) => {
  if (f && "close" in f && typeof f.close === "function") f.close()
}

/** Unlock body scroll — clears both body and html so nothing stays stuck. */
const unlockBodyScroll = () => {
  document.body.style.overflow = ""
  document.body.style.touchAction = ""
  document.documentElement.style.overflow = ""
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AirlockHero({
  desktopFrameBasePath    = "/frames/frame_",
  mobileFrameBasePath     = "/frames-mobile/frame_",
  mobileLandFrameBasePath = "/frames-mobile-land/frame_",
  desktopFrameCount       = 848,
  mobileFrameCount        = 678,
  desktopFrameExtension   = ".jpg",
  mobileFrameExtension    = ".webp",
  title      = "THE AIRLOCK OPENS",
  scrollHint = "SCROLL",
  tagline    = "Everything you know fits in one half of the frame.",
  signature  = false,
  scrubDistance = 7800,
  holdDistance  = 1200,
  theme      = "vacuum",
  skipLabel  = "Skip intro",
  onNavigate,
  className,
  style,
}: AirlockHeroProps) {
  const palette = PALETTES[theme]

  // Input device (scroll engine) vs orientation (frame resolution — 3-tier routing)
  const [isTouchDevice] = useState<boolean>(() => checkTouchDevice())
  const [isPortrait, setIsPortrait] = useState<boolean>(() => checkPortrait())
  const activeBasePath = isTouchDevice
    ? (isPortrait ? mobileFrameBasePath : mobileLandFrameBasePath)
    : desktopFrameBasePath
  const activeFrameCount = isTouchDevice ? mobileFrameCount : desktopFrameCount
  const activeExtension  = isTouchDevice ? mobileFrameExtension : desktopFrameExtension

  // Preloader state
  const hasBootedRef           = useRef(false)
  const isActivelyScrollingRef = useRef(false)
  const governorDowngradedRef  = useRef(false)
  const [loadProgress,  setLoadProgress]  = useState(0)
  const [isLoaded,      setIsLoaded]      = useState(false)
  const [loaderVisible, setLoaderVisible] = useState(true)
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null)
  const [hotspotAnchor, setHotspotAnchor] = useState<{ x: number; y: number }>({ x: 0.5, y: 0.5 })
  const [roverHovered, setRoverHovered] = useState(false)
  const [isWarping, setIsWarping] = useState(false)
  const isLoadedRef        = useRef(false)
  const isPortraitRef      = useRef(isPortrait)
  const activeHotspotIdRef = useRef<string | null>(null)
  const currentVpRef       = useRef(0)

  useEffect(() => { isLoadedRef.current = isLoaded }, [isLoaded])
  useEffect(() => { isPortraitRef.current = isPortrait }, [isPortrait])
  useEffect(() => { activeHotspotIdRef.current = activeHotspotId }, [activeHotspotId])

  // Refs
  const runwayRef             = useRef<HTMLDivElement>(null)
  const sectionRef            = useRef<HTMLDivElement>(null)
  const canvasRef             = useRef<HTMLCanvasElement>(null)
  const reticleRef            = useRef<HTMLButtonElement>(null)
  const roverRef              = useRef<HTMLButtonElement>(null)
  const roverTiltRef          = useRef<HTMLDivElement>(null)
  const cardRef               = useRef<HTMLElement>(null)
  const leaderLineRef         = useRef<SVGPolylineElement>(null)
  const leaderDotRef          = useRef<SVGCircleElement>(null)
  const hoverCloseTimerRef    = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const blobsRef              = useRef<(Blob | null)[]>([])
  const framesMapRef          = useRef<Map<number, FrameSource>>(new Map())
  const controllersRef        = useRef<Map<number, AbortController>>(new Map())
  const lastRenderedFrameRef  = useRef<number>(-1)
  const lastRenderedZoomRef   = useRef<number>(-1)
  const lastRenderedFocusXRef = useRef<number>(-1)
  const lastRenderedFocusYRef = useRef<number>(-1)
  const lastRenderedWidthRef  = useRef<number>(-1)
  const titleRef             = useRef<HTMLDivElement>(null)
  const hintRef    = useRef<HTMLDivElement>(null)
  const taglineRef = useRef<HTMLDivElement>(null)
  const chapterRef = useRef<HTMLDivElement>(null)
  const barRef     = useRef<HTMLDivElement>(null)
  const scrimRef   = useRef<HTMLDivElement>(null)
  const releaseRef = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)

  // ── Orientation listener ─────────────────────────────────────────────────
  useEffect(() => {
    const check = () => setIsPortrait(checkPortrait())
    window.addEventListener("resize", check, { passive: true })
    window.addEventListener("orientationchange", check, { passive: true })
    return () => {
      window.removeEventListener("resize", check)
      window.removeEventListener("orientationchange", check)
    }
  }, [])

  // ── Body scroll lock ONLY while preloader is active ──────────────────────
  // FIX: We only lock body scroll during loading. Once isLoaded=true we
  //      immediately clear all locks on BOTH body and html. On mobile, the
  //      sticky runway needs normal window scrolling — we never re-apply
  //      overflow:hidden or touchAction:none after the preloader is gone.
  useEffect(() => {
    if (!isLoaded && !hasBootedRef.current) {
      document.body.style.overflow = "hidden"
      document.documentElement.style.overflow = "hidden"
    } else {
      unlockBodyScroll()
    }
    return unlockBodyScroll
  }, [isLoaded])

  // ── Main effect: frame loading + scroll engine ───────────────────────────
  useEffect(() => {
    const canvas  = canvasRef.current
    const section = sectionRef.current
    const runway  = runwayRef.current
    if (!canvas || !section || activeFrameCount <= 0) return
    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true })
    if (!ctx) return

    const isMobile     = isTouchDevice
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    let   effectiveDpr = isMobile
      ? (governorDowngradedRef.current ? 0.85 : Math.min(window.devicePixelRatio || 1, 1.0))
      : (governorDowngradedRef.current ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25))
    const windowRadius = isMobile ? 15 : 35
    const initialWindowEnd = Math.min(activeFrameCount - 1, windowRadius)
    const MAX_PARALLEL = 2

    let cancelled     = false
    let rafId         = 0
    let target        = 0
    let shown         = 0
    let moved         = false
    let locked        = false
    let lockedY       = 0
    let released      = false
    let lastY         = 0
    let lastWinCenter = -1
    let settledFrames = 0
    let avgDrawMs     = 0
    let drawSamples   = 0
    let cameraZoom    = 1.0
    let cameraFocusX  = 0.5
    let cameraFocusY  = 0.5
    let scrollIdleTimer: ReturnType<typeof setTimeout> | undefined
    const idleWaiters: Array<() => void> = []
    const settledInitialFrames = new Set<number>()
    let currentlyDisplayedBitmap: FrameSource | null = null
    const pendingCloseTimers = new Set<ReturnType<typeof setTimeout>>()

    const waitUntilIdle = () =>
      !isActivelyScrollingRef.current
        ? Promise.resolve()
        : new Promise<void>((res) => { idleWaiters.push(res) })

    const markActivelyScrolling = () => {
      isActivelyScrollingRef.current = true
      if (scrollIdleTimer) clearTimeout(scrollIdleTimer)
      scrollIdleTimer = setTimeout(() => {
        isActivelyScrollingRef.current = false
        while (idleWaiters.length > 0) idleWaiters.shift()!()
        lastWinCenter = -1
        updateWindow(Math.round(clamp(shown / scrubShare, 0, 1) * (activeFrameCount - 1)))
        flushDecodeQueue()
      }, 150)
    }

    const deferCloseFrame = (f: FrameSource | null | undefined) => {
      if (!f || f === currentlyDisplayedBitmap) return
      const timer = setTimeout(() => {
        pendingCloseTimers.delete(timer)
        if (f !== currentlyDisplayedBitmap) closeFrame(f)
      }, 150)
      pendingCloseTimers.add(timer)
    }

    const totalDist  = scrubDistance + holdDistance
    const scrubShare = isMobile ? 1 : scrubDistance / totalDist

    if (!hasBootedRef.current) {
      setLoadProgress(0)
      setIsLoaded(false)
      setLoaderVisible(true)
    }
    blobsRef.current = new Array(activeFrameCount).fill(null)
    for (const f of framesMapRef.current.values()) closeFrame(f)
    framesMapRef.current.clear()
    lastRenderedFrameRef.current  = -1
    lastRenderedZoomRef.current   = -1
    lastRenderedFocusXRef.current = -1
    lastRenderedFocusYRef.current = -1
    lastRenderedWidthRef.current  = -1

    // ── Progress / loaded gate ────────────────────────────────────────────
    const triggerLoaded = () => {
      if (cancelled || hasBootedRef.current) return
      hasBootedRef.current = true
      unlockBodyScroll()
      setIsLoaded(true)
      setTimeout(() => { if (!cancelled) setLoaderVisible(false) }, 500)
    }

    const maybeTriggerLoaded = () => {
      if (cancelled || hasBootedRef.current) return
      if (settledFrames >= activeFrameCount && settledInitialFrames.size > initialWindowEnd) {
        triggerLoaded()
      }
    }

    const onFrameSettled = (index: number, needsInitialDecode: boolean) => {
      if (cancelled) return
      settledFrames++
      if (!needsInitialDecode && index <= initialWindowEnd) {
        settledInitialFrames.add(index)
      }
      if (!hasBootedRef.current) {
        const pct = Math.min(100, Math.round((settledFrames / activeFrameCount) * 100))
        setLoadProgress(pct)
        maybeTriggerLoaded()
      }
    }

    // 3-second hard safety timeout on initial boot
    const safetyTimeout = !hasBootedRef.current
      ? setTimeout(() => {
          if (!cancelled && !hasBootedRef.current) {
            settledFrames = activeFrameCount
            setLoadProgress(100)
            triggerLoaded()
          }
        }, 3_000)
      : undefined

    // ── Canvas sizing ─────────────────────────────────────────────────────
    const sizeCanvas = () => {
      const w = Math.max(1, Math.round(section.clientWidth  * effectiveDpr))
      const h = Math.max(1, Math.round(section.clientHeight * effectiveDpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = governorDowngradedRef.current ? "low" : "high"
        lastRenderedFrameRef.current  = -1
        lastRenderedFocusXRef.current = -1
        lastRenderedFocusYRef.current = -1
        lastRenderedWidthRef.current  = -1
      }
    }

    // ── Draw helpers ──────────────────────────────────────────────────────
    const drawFrame = (img: FrameSource, isMoving: boolean, zoom: number, focusX: number, focusY: number) => {
      const cw = canvas.width, ch = canvas.height
      const iw = "naturalWidth"  in img ? img.naturalWidth  : img.width
      const ih = "naturalHeight" in img ? img.naturalHeight : img.height
      if (!cw || !ch || !iw || !ih) return
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = governorDowngradedRef.current
        ? "low"
        : (isMoving && zoom <= 1.02 ? "medium" : "high")
      const sc = Math.max(cw / iw, ch / ih)
      currentlyDisplayedBitmap = img
      ctx.save()
      if (zoom !== 1) {
        ctx.translate(cw * focusX, ch * focusY)
        ctx.scale(zoom, zoom)
        ctx.translate(-cw * focusX, -ch * focusY)
      }
      ctx.drawImage(img, (cw - iw * sc) * 0.5, (ch - ih * sc) * 0.5, iw * sc, ih * sc)
      ctx.restore()
    }

    const findNearest = (ti: number): { index: number; img: FrameSource } | null => {
      const map = framesMapRef.current
      const exact = map.get(ti)
      if (exact) return { index: ti, img: exact }
      for (let o = 1; o <= 30; o++) {
        const b = ti - o; if (b >= 0)               { const fb = map.get(b); if (fb) return { index: b, img: fb } }
        const a = ti + o; if (a < activeFrameCount) { const fa = map.get(a); if (fa) return { index: a, img: fa } }
      }
      // Fallback if user jumped past ±30 before any nearby frame decoded
      let bestIdx = -1, bestDist = Infinity, bestImg: FrameSource | null = null
      for (const [idx, img] of map.entries()) {
        const d = Math.abs(idx - ti)
        if (d < bestDist) { bestDist = d; bestIdx = idx; bestImg = img }
      }
      return bestImg ? { index: bestIdx, img: bestImg } : null
    }

    // ── Decode queue (strict max 2 concurrent createImageBitmap calls) ───
    const decoding    = new Set<number>()
    let   activeTasks = 0
    const decodeQueue: Array<{ index: number; blob: Blob }> = []

    const commitFrame = (index: number, source: FrameSource) => {
      if (cancelled) { closeFrame(source); return }
      const map = framesMapRef.current
      const prev = map.get(index)
      if (prev && prev !== source) deferCloseFrame(prev)
      map.set(index, source)
      decoding.delete(index)
      if (index === 0) {
        sizeCanvas(); drawFrame(source, false, 1, 0.5, 0.5)
        lastRenderedFrameRef.current  = 0
        lastRenderedZoomRef.current   = 1
        lastRenderedFocusXRef.current = 0.5
        lastRenderedFocusYRef.current = 0.5
        lastRenderedWidthRef.current  = canvas.width
        setReady(true)
        if (reduceMotion) { target = shown = 1; moved = true; paint(1, true) }
      } else {
        const cur = Math.round(clamp(shown / scrubShare, 0, 1) * (activeFrameCount - 1))
        if (index === cur) paint(shown, true)
      }
      if (index <= initialWindowEnd) settledInitialFrames.add(index)
      maybeTriggerLoaded()
    }

    const flushDecodeQueue = () => {
      const maxConcurrent = isActivelyScrollingRef.current ? 1 : MAX_PARALLEL
      const activeTarget  = Math.round(clamp(shown / scrubShare, 0, 1) * (activeFrameCount - 1))
      while (activeTasks < maxConcurrent && decodeQueue.length > 0) {
        if (isActivelyScrollingRef.current && decodeQueue[0].index !== activeTarget) break
        const task = decodeQueue.shift()!
        if (cancelled || framesMapRef.current.has(task.index) || decoding.has(task.index)) continue
        activeTasks++
        decoding.add(task.index)
        const run = async () => {
          try {
            if (typeof createImageBitmap === "function") {
              let bmp: ImageBitmap
              try {
                bmp = await createImageBitmap(task.blob, {
                  premultiplyAlpha: "none",
                  colorSpaceConversion: "none",
                })
              } catch {
                bmp = await createImageBitmap(task.blob)
              }
              commitFrame(task.index, bmp)
            } else {
              const url = URL.createObjectURL(task.blob)
              await new Promise<void>((res) => {
                const img = new Image(); img.decoding = "async"
                img.onload  = () => { URL.revokeObjectURL(url); commitFrame(task.index, img); res() }
                img.onerror = () => { URL.revokeObjectURL(url); res() }
                img.src = url
              })
            }
          } catch {
            decoding.delete(task.index)
            if (task.index <= initialWindowEnd) {
              settledInitialFrames.add(task.index)
              maybeTriggerLoaded()
            }
          }
          finally {
            decoding.delete(task.index)
            if (task.index <= initialWindowEnd && !framesMapRef.current.has(task.index)) {
              settledInitialFrames.add(task.index)
              maybeTriggerLoaded()
            }
            activeTasks--
            flushDecodeQueue()
          }
        }
        void run()
      }
    }

    const scheduleDecode = (index: number, blob: Blob, priority = false) => {
      if (framesMapRef.current.has(index) || decoding.has(index)) return
      const existingIdx = decodeQueue.findIndex((t) => t.index === index)
      if (existingIdx !== -1) {
        if (!priority) return
        decodeQueue.splice(existingIdx, 1)
      }
      if (priority) decodeQueue.unshift({ index, blob })
      else          decodeQueue.push({ index, blob })
      flushDecodeQueue()
    }

    // ── Sliding window (decode only ±windowRadius; defer .close() outside)
    const updateWindow = (center: number) => {
      if (center === lastWinCenter) return
      lastWinCenter = center
      const map = framesMapRef.current
      const B   = blobsRef.current
      for (const [idx, bmp] of map.entries()) {
        if (bmp !== currentlyDisplayedBitmap && Math.abs(idx - center) > windowRadius) {
          map.delete(idx)
          deferCloseFrame(bmp)
        }
      }
      const lo = Math.max(0, center - windowRadius)
      const hi = Math.min(activeFrameCount - 1, center + windowRadius)
      for (let o = windowRadius; o >= 0; o--) {
        const r = center + o; if (r <= hi && B[r] && !map.has(r)) scheduleDecode(r, B[r]!, o < 8)
        const l = center - o; if (l >= lo && l !== r && B[l] && !map.has(l)) scheduleDecode(l, B[l]!, o < 8)
      }
    }

    // ── paint() with dirty-flag render guard & hotspot camera zoom ────────
    const paint = (progress: number, force = false) => {
      const vp         = clamp(progress / scrubShare, 0, 1)
      currentVpRef.current = vp
      const ti         = Math.round(vp * (activeFrameCount - 1))
      const isMoving   = Math.abs(target - shown) > 0.0005

      const chandrayaan = SPACE_HOTSPOTS[0]
      const hotspotPos  = isLoadedRef.current
        ? interpolateHotspot(chandrayaan, vp, isMobile && isPortraitRef.current)
        : null
      const isHotspotActive = activeHotspotIdRef.current === chandrayaan.id && hotspotPos !== null

      if (activeHotspotIdRef.current === chandrayaan.id && !hotspotPos) {
        activeHotspotIdRef.current = null
        setActiveHotspotId(null)
      }

      const targetZoom   = isHotspotActive ? 1.22 : (1 + vp * 0.03)
      const targetFocusX = isHotspotActive && hotspotPos ? hotspotPos.x : 0.5
      const targetFocusY = isHotspotActive && hotspotPos ? hotspotPos.y : 0.5
      cameraZoom   += (targetZoom - cameraZoom) * 0.08
      cameraFocusX += (targetFocusX - cameraFocusX) * 0.08
      cameraFocusY += (targetFocusY - cameraFocusY) * 0.08

      if (!isActivelyScrollingRef.current) {
        updateWindow(ti)
      }
      if (!framesMapRef.current.has(ti) && blobsRef.current[ti]) {
        scheduleDecode(ti, blobsRef.current[ti]!, true)
      }

      const isDirty =
        force ||
        ti !== lastRenderedFrameRef.current ||
        Math.abs(cameraZoom - lastRenderedZoomRef.current) > 0.0005 ||
        Math.abs(cameraFocusX - lastRenderedFocusXRef.current) > 0.0005 ||
        Math.abs(cameraFocusY - lastRenderedFocusYRef.current) > 0.0005 ||
        lastRenderedWidthRef.current !== canvas.width

      if (isDirty) {
        const f = findNearest(ti)
        if (f) {
          const t0 = !governorDowngradedRef.current && isMoving ? performance.now() : 0
          drawFrame(f.img, isMoving, cameraZoom, cameraFocusX, cameraFocusY)
          if (t0 > 0) {
            const dt = performance.now() - t0
            avgDrawMs = drawSamples === 0 ? dt : avgDrawMs * 0.8 + dt * 0.2
            drawSamples++
            if (drawSamples >= 8 && avgDrawMs > 20) {
              governorDowngradedRef.current = true
              effectiveDpr = isMobile ? 0.85 : 1.0
              sizeCanvas()
              ctx.imageSmoothingQuality = "low"
            }
          }
          lastRenderedFrameRef.current  = ti
          lastRenderedZoomRef.current   = cameraZoom
          lastRenderedFocusXRef.current = cameraFocusX
          lastRenderedFocusYRef.current = cameraFocusY
          lastRenderedWidthRef.current  = canvas.width
        }
      }

      if (reticleRef.current) {
        if (hotspotPos && isLoadedRef.current) {
          const sx = cameraFocusX + (hotspotPos.x - cameraFocusX) * cameraZoom
          const sy = cameraFocusY + (hotspotPos.y - cameraFocusY) * cameraZoom
          reticleRef.current.style.opacity = "1"
          reticleRef.current.style.pointerEvents = "auto"
          reticleRef.current.style.left = `${sx * 100}%`
          reticleRef.current.style.top = `${sy * 100}%`

          if (isHotspotActive && leaderLineRef.current && leaderDotRef.current && cardRef.current) {
            const sRect = section.getBoundingClientRect()
            const cRect = cardRef.current.getBoundingClientRect()
            const rx = sx * sRect.width
            const ry = sy * sRect.height
            const cx = cRect.right - sRect.left
            const cy = cRect.top - sRect.top + cRect.height * 0.5
            const elbowX = cx + Math.max(24, (rx - cx) * 0.35)
            leaderLineRef.current.setAttribute("points", `${cx},${cy} ${elbowX},${cy} ${rx},${ry}`)
            leaderDotRef.current.setAttribute("cx", String(rx))
            leaderDotRef.current.setAttribute("cy", String(ry))
          }
        } else {
          reticleRef.current.style.opacity = "0"
          reticleRef.current.style.pointerEvents = "none"
        }
      }

      if (roverRef.current) {
        if (isLoadedRef.current && vp >= 0.34 && vp <= 0.48) {
          const roverT = clamp((vp - 0.34) / (0.48 - 0.34), 0, 1)
          const usePortrait = isMobile && isPortraitRef.current
          const cwCss = section.clientWidth || 1
          const chCss = section.clientHeight || 1
          const minDim = Math.min(cwCss, chCss)
          const centerX = cwCss * 0.50
          const centerY = chCss * 0.51
          const arcRadius = usePortrait ? minDim * 0.34 : minDim * 0.31
          const startRad = (148 * Math.PI) / 180
          const endRad = (205 * Math.PI) / 180
          const theta = startRad + (endRad - startRad) * roverT
          const rx = (centerX + Math.cos(theta) * arcRadius) / cwCss
          const ry = (centerY + Math.sin(theta) * arcRadius) / chCss
          const tangentDeg = (theta * 180) / Math.PI + 90
          const sx = cameraFocusX + (rx - cameraFocusX) * cameraZoom
          const sy = cameraFocusY + (ry - cameraFocusY) * cameraZoom
          roverRef.current.style.opacity = "1"
          roverRef.current.style.pointerEvents = "auto"
          roverRef.current.style.left = `${sx * 100}%`
          roverRef.current.style.top = `${sy * 100}%`
          if (roverTiltRef.current) {
            roverTiltRef.current.style.transform = `rotate(${tangentDeg.toFixed(2)}deg)`
          }
        } else {
          roverRef.current.style.opacity = "0"
          roverRef.current.style.pointerEvents = "none"
        }
      }

      const tA  = 1 - clamp(vp / 0.16, 0, 1)
      if (scrimRef.current) scrimRef.current.style.opacity = String(tA)
      if (titleRef.current) {
        titleRef.current.style.opacity   = String(tA)
        titleRef.current.style.transform = `translateY(${(1 - tA) * -24}px) scale(${0.96 + tA * 0.04})`
        titleRef.current.style.filter    = `blur(${(1 - tA) * 10}px)`
      }
      if (hintRef.current) hintRef.current.style.opacity = moved ? "0" : "1"
      if (chapterRef.current) {
        const lbl = getChapterLabel(vp)
        if (chapterRef.current.textContent !== lbl) chapterRef.current.textContent = lbl
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`
    }

    // ── Frame fetch (Blob only; decode only inside sliding window) ────────
    const fetchFrame = async (index: number, decodeNow: boolean) => {
      if (cancelled) return
      const pad = String(index + 1).padStart(3, "0")
      const url = `${activeBasePath}${pad}${activeExtension}`
      const controller = new AbortController()
      controllersRef.current.set(index, controller)
      let scheduledInitialDecode = false
      try {
        const res = await fetch(url, { signal: controller.signal })
        if (res.ok && !cancelled) {
          const blob = await res.blob()
          if (!cancelled) {
            blobsRef.current[index] = blob
            const near = lastWinCenter >= 0 && Math.abs(index - lastWinCenter) <= windowRadius
            if (decodeNow || near) {
              if (index <= initialWindowEnd) scheduledInitialDecode = true
              scheduleDecode(index, blob, index === 0)
            }
          }
        }
      } catch {
        /* network error or abort — count as settled in finally */
      } finally {
        controllersRef.current.delete(index)
        onFrameSettled(index, scheduledInitialDecode)
      }
    }

    const prewarmFrame = async (index: number) => {
      if (cancelled) return
      const pad = String(index + 1).padStart(3, "0")
      const url = `${activeBasePath}${pad}${activeExtension}`
      try {
        await fetch(url, { priority: "low" } as RequestInit)
      } catch {
        /* ignore prewarm network errors */
      }
    }

    sizeCanvas()
    const ro = new ResizeObserver(() => { sizeCanvas(); paint(shown, true) })
    ro.observe(section)

    // Preload initial ±24 window first, then remaining frames in batches of 12
    const preload = async () => {
      const initial: number[] = []
      const rest:    number[] = []
      for (let i = 0; i < activeFrameCount; i++) {
        (i <= initialWindowEnd ? initial : rest).push(i)
      }
      for (let i = 0; i < initial.length; i += 12) {
        if (cancelled) break
        await Promise.all(initial.slice(i, i + 12).map((j) => fetchFrame(j, true)))
      }
      for (let i = 0; i < rest.length; i += 12) {
        if (cancelled) break
        await waitUntilIdle()
        if (cancelled) break
        await Promise.all(rest.slice(i, i + 12).map((j) => prewarmFrame(j)))
      }
    }
    void preload()

    // ── MOBILE: native position:sticky runway ─────────────────────────────
    // FIX: no touchAction:none, no position:fixed on body. The runway div is
    //      420vh tall and the section is sticky top-0. Window scrolling drives
    //      the progress; we read runway.getBoundingClientRect().top in RAF.
    if (isMobile) {
      window.addEventListener("touchstart", markActivelyScrolling, { passive: true })
      window.addEventListener("scroll", markActivelyScrolling, { passive: true })
      if (!reduceMotion) {
        const tick = () => {
          if (runway) {
            const rect   = runway.getBoundingClientRect()
            const scroll = Math.max(1, runway.offsetHeight - window.innerHeight)
            const raw    = clamp(-rect.top / scroll, 0, 1)
            if (activeHotspotIdRef.current !== null && Math.abs(raw - target) > 0.006) {
              activeHotspotIdRef.current = null
              setActiveHotspotId(null)
            }
            if (activeHotspotIdRef.current === null) {
              target = raw
              if (target > 0.001) moved = true
            }
          }
          shown += (target - shown) * 0.18
          paint(shown)
          rafId = requestAnimationFrame(tick)
        }
        rafId = requestAnimationFrame(tick)
      } else {
        target = shown = 1; moved = true; paint(1, true)
      }
      releaseRef.current = () => {
        if (runway)
          window.scrollTo({ top: runway.offsetTop + runway.offsetHeight, behavior: "smooth" })
      }
      return () => {
        cancelled = true
        if (safetyTimeout) clearTimeout(safetyTimeout)
        if (scrollIdleTimer) clearTimeout(scrollIdleTimer)
        isActivelyScrollingRef.current = false
        window.removeEventListener("touchstart", markActivelyScrolling)
        window.removeEventListener("scroll", markActivelyScrolling)
        for (const t of pendingCloseTimers) clearTimeout(t)
        pendingCloseTimers.clear()
        ro.disconnect()
        cancelAnimationFrame(rafId)
        for (const f of framesMapRef.current.values()) closeFrame(f)
        framesMapRef.current.clear(); blobsRef.current = []
        unlockBodyScroll()
      }
    }

    // ── DESKTOP: position:fixed wheel lock ────────────────────────────────
    // FIX: wheel/key listeners are always registered (not gated on isLoaded),
    //      but consume() checks `locked` which is only true after engageLock().
    //      The preloader overlay's pointerEvents are set to "none" the instant
    //      isLoaded becomes true (via inline style on the overlay element),
    //      so wheel events reach the window immediately.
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
    const consume = (dy: number) => {
      if (!locked) return false
      if (activeHotspotIdRef.current !== null) return true
      if (target >= 1 && shown > 0.98 && dy > 0) { releaseLock(); return false }
      target = clamp(target + dy / totalDist, 0, 1)
      if (target > 0.001) moved = true
      return true
    }
    const onWheel  = (e: WheelEvent)    => { if (consume(e.deltaY)) e.preventDefault() }
    const onKey    = (e: KeyboardEvent) => {
      const s = KEY_STEPS[e.key]
      if (s !== undefined && consume(s)) e.preventDefault()
    }
    const onScroll = () => {
      if (locked || !released) return
      const y = window.scrollY, climbing = y < lastY; lastY = y
      if (climbing && y <= section.offsetTop) { target = shown = 1; paint(1, true); engageLock() }
    }
    if (!reduceMotion) {
      if (window.scrollY <= section.offsetTop + 1) engageLock()
      window.addEventListener("wheel",   onWheel, { passive: false })
      window.addEventListener("keydown", onKey)
      window.addEventListener("scroll",  onScroll, { passive: true })
      const tick = () => { shown += (target - shown) * 0.18; paint(shown); rafId = requestAnimationFrame(tick) }
      rafId = requestAnimationFrame(tick)
    } else {
      target = shown = 1; moved = true; paint(1, true)
    }
    releaseRef.current = () => { target = shown = 1; moved = true; paint(1, true); releaseLock() }
    return () => {
      cancelled = true
      clearTimeout(safetyTimeout)
      for (const t of pendingCloseTimers) clearTimeout(t)
      pendingCloseTimers.clear()
      ro.disconnect()
      window.removeEventListener("wheel",   onWheel)
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("scroll",  onScroll)
      cancelAnimationFrame(rafId); releaseLock()
      for (const f of framesMapRef.current.values()) closeFrame(f)
      framesMapRef.current.clear(); blobsRef.current = []
      unlockBodyScroll()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTouchDevice, activeBasePath, activeFrameCount, activeExtension, scrubDistance, holdDistance])

  const handleSkip = useCallback(() => releaseRef.current(), [])

  const triggerRoverWarp = () => {
    if (isWarping) return
    setIsWarping(true)
    setTimeout(() => {
      unlockBodyScroll()
      if (onNavigate) {
        onNavigate("/events/lunar-line-follower")
      } else {
        window.history.pushState({}, "", "/events/lunar-line-follower")
        window.dispatchEvent(new PopStateEvent("popstate"))
      }
    }, 400)
  }

  const activeHotspot = activeHotspotId
    ? (SPACE_HOTSPOTS.find((h) => h.id === activeHotspotId) ?? null)
    : null

  const cancelHoverClose = () => {
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current)
      hoverCloseTimerRef.current = undefined
    }
  }

  const scheduleHoverClose = () => {
    cancelHoverClose()
    hoverCloseTimerRef.current = setTimeout(() => {
      setActiveHotspotId(null)
    }, 120)
  }

  const activateHotspot = (id: string) => {
    cancelHoverClose()
    const hotspot = SPACE_HOTSPOTS.find((h) => h.id === id)
    if (!hotspot) return
    const pos = interpolateHotspot(hotspot, currentVpRef.current, isTouchDevice && isPortraitRef.current)
    if (pos) setHotspotAnchor({ x: pos.x, y: pos.y })
    setActiveHotspotId(id)
  }

  const handleSectionClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (DEBUG_HOTSPOT_COORDS && sectionRef.current) {
      const rect = sectionRef.current.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width)
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height)
      console.log("[HOTSPOT_DEBUG]", {
        progress: Number(currentVpRef.current.toFixed(4)),
        x: Number(nx.toFixed(4)),
        y: Number(ny.toFixed(4)),
      })
    }
    if (isTouchDevice && activeHotspotId !== null) {
      setActiveHotspotId(null)
    }
    if (isTouchDevice && roverHovered) {
      setRoverHovered(false)
    }
  }

  // ── Hero canvas layer ────────────────────────────────────────────────────
  const heroInner = (
    <div
      ref={sectionRef}
      onClick={handleSectionClick}
      className={cn(
        isTouchDevice
          ? "sticky top-0 min-h-screen h-[100lvh] w-full overflow-hidden"
          : "relative h-[100dvh] w-full overflow-hidden",
        className,
      )}
      // FIX: on touch devices, touch-action:pan-y once loaded so the browser
      //      handles vertical fling natively in both portrait & landscape.
      style={{ background: palette.backdrop, touchAction: isTouchDevice && isLoaded ? "pan-y" : undefined, ...style }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        style={{ opacity: ready ? 1 : 0, transformOrigin: "center center", willChange: "transform", transition: "opacity 0.6s ease" }}
      />
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,7,13,0.38), rgba(5,7,13,0) 30%, rgba(5,7,13,0.15) 70%, rgba(5,7,13,0.58))" }} />
      <div ref={scrimRef} className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 62% 44% at 50% 50%, rgba(5,7,13,0.68), rgba(5,7,13,0) 72%)" }} />
      <style>{`@keyframes airlock-breathe{0%,100%{transform:scale(1);opacity:.72}50%{transform:scale(1.35);opacity:.22}}@keyframes rover-strobe{0%,100%{opacity:.95;transform:scale(1)}45%{opacity:.35;transform:scale(.82)}75%{opacity:.85;transform:scale(1.12)}}`}</style>
      {/* ── Orbital Light-Anomaly Easter Egg (Moon Dark Limb 0.34–0.48) ── */}
      <button
        ref={roverRef}
        type="button"
        aria-label="Signal Lock: Lunar Rover Track — Enter Bot Race"
        onMouseEnter={() => { if (!isTouchDevice) setRoverHovered(true) }}
        onMouseLeave={() => { if (!isTouchDevice) setRoverHovered(false) }}
        onClick={(e) => {
          e.stopPropagation()
          if (isTouchDevice && !roverHovered) {
            setRoverHovered(true)
            return
          }
          triggerRoverWarp()
        }}
        className="group absolute z-20 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
        style={{
          opacity: 0,
          pointerEvents: "none",
          left: "20%",
          top: "51%",
          transition: "opacity 0.3s ease",
        }}
      >
        {/* Diffuse Orbital Light & Strobe Signature (tangent to lunar limb) */}
        <div
          ref={roverTiltRef}
          className="pointer-events-none relative flex items-center justify-center mix-blend-screen"
          style={{ transform: "rotate(-90deg)" }}
        >
          {/* Diffuse Headlight Wash: 28px × 12px elliptical radial glow */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[12px] w-[28px] -translate-y-1/2 rounded-full blur-[3px] transition-opacity duration-300"
            style={{
              background: roverHovered
                ? "radial-gradient(ellipse at 25% 50%, rgba(255,248,231,0.45) 0%, rgba(255,248,231,0.14) 55%, rgba(255,248,231,0) 100%)"
                : "radial-gradient(ellipse at 25% 50%, rgba(255,248,231,0.28) 0%, rgba(255,248,231,0.08) 55%, rgba(255,248,231,0) 100%)",
            }}
          />
          {/* Navigational Strobe Pulse: 14px soft radial bloom + 3px pinpoint core */}
          <span
            aria-hidden="true"
            className="pointer-events-none relative flex h-[14px] w-[14px] items-center justify-center"
            style={{ animation: "rover-strobe 2.4s ease-in-out infinite" }}
          >
            <span
              className="absolute inset-0 rounded-full blur-[2px]"
              style={{
                background: "radial-gradient(circle, rgba(253,230,138,0.65) 0%, rgba(255,248,231,0.22) 55%, rgba(255,248,231,0) 100%)",
              }}
            />
            <span className="relative h-[3px] w-[3px] rounded-full bg-[#fde68a]" />
          </span>
        </div>

        {/* Aerospace Target Lock Corner-Bracket Reticle (snaps on hover/tap) */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute h-9 w-9 transition-all duration-200 ease-out",
            roverHovered ? "scale-100 opacity-100" : "scale-125 opacity-0",
          )}
        >
          <span className="absolute left-0 top-0 h-2 w-2 border-l border-t border-amber-200/85" />
          <span className="absolute right-0 top-0 h-2 w-2 border-r border-t border-amber-200/85" />
          <span className="absolute bottom-0 left-0 h-2 w-2 border-b border-l border-amber-200/85" />
          <span className="absolute bottom-0 right-0 h-2 w-2 border-b border-r border-amber-200/85" />
        </span>

        {/* Signal Lock + Frosted-Obsidian Pill */}
        <span
          className={cn(
            "pointer-events-none absolute bottom-[calc(100%-2px)] left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap transition-all duration-200",
            roverHovered ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
          )}
        >
          <span className="font-mono text-[9px] tracking-[0.18em] text-amber-200/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            [ SIGNAL LOCK // LUNAR ROVER TRACK ]
          </span>
          <span className="rounded-full border border-white/20 bg-black/85 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.16em] text-amber-200 shadow-lg backdrop-blur-md">
            ENTER BOT RACE →
          </span>
        </span>
      </button>
      {/* ── High-Contrast Aerospace Callout Trigger (Stable w-28 h-28 Hit Zone) ── */}
      <button
        ref={reticleRef}
        type="button"
        aria-label="Inspect Chandrayaan-3 telemetry"
        onMouseEnter={() => { if (!isTouchDevice) activateHotspot("chandrayaan") }}
        onMouseLeave={() => { if (!isTouchDevice) scheduleHoverClose() }}
        onClick={(e) => {
          e.stopPropagation()
          if (isTouchDevice) {
            if (activeHotspotId === "chandrayaan") setActiveHotspotId(null)
            else activateHotspot("chandrayaan")
          }
        }}
        className="absolute z-20 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
        style={{
          opacity: 0,
          pointerEvents: "none",
          left: "80%",
          top: "44%",
          transition: "opacity 0.25s ease",
        }}
      >
        {/* Slow 2.8s breathing ring */}
        <span
          className="pointer-events-none absolute h-[22px] w-[22px] rounded-full border border-amber-300/70"
          style={{ animation: "airlock-breathe 2.8s ease-in-out infinite" }}
        />
        {/* 22px dark obsidian ring + 10px crisp white core */}
        <span className="pointer-events-none relative flex h-[22px] w-[22px] items-center justify-center rounded-full border border-amber-300/80 bg-black/85 shadow-[0_0_16px_rgba(0,0,0,0.9)]">
          <span className="h-2.5 w-2.5 rounded-full bg-white" />
        </span>
        {/* Frosted-obsidian tag pill (fades out when card expands) */}
        <span
          className={cn(
            "pointer-events-none absolute right-[calc(50%+18px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border border-white/20 bg-black/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] text-amber-200 backdrop-blur-md transition-all duration-200",
            activeHotspotId === "chandrayaan" ? "scale-95 opacity-0" : "scale-100 opacity-100",
          )}
        >
          INSPECT // CHANDRAYAAN-3
        </span>
      </button>
      {/* ── Angled SVG Telemetry Leader Line ── */}
      {activeHotspot && !isTouchDevice && (
        <svg className="pointer-events-none absolute inset-0 z-[25] h-full w-full" aria-hidden="true">
          <polyline
            ref={leaderLineRef}
            fill="none"
            stroke="rgba(253, 224, 71, 0.55)"
            strokeWidth={1}
            points="0,0 0,0"
          />
          <circle
            ref={leaderDotRef}
            cx={0}
            cy={0}
            r={2.5}
            fill="rgba(253, 224, 71, 0.9)"
          />
        </svg>
      )}
      {/* ── Left-Side Aerospace Telemetry & Story HUD Card ── */}
      {activeHotspot && (
        <aside
          ref={cardRef}
          onMouseEnter={() => { if (!isTouchDevice) cancelHoverClose() }}
          onMouseLeave={() => { if (!isTouchDevice) scheduleHoverClose() }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label={activeHotspot.title}
          className="absolute z-30 w-[310px] max-w-[calc(100vw-32px)] rounded-lg border border-white/15 bg-black/80 p-4 text-left text-slate-100 shadow-2xl backdrop-blur-xl transition-all duration-300"
          style={{
            fontFamily: SANS,
            left: isTouchDevice
              ? "50%"
              : "clamp(16px, calc(36% - 310px), calc(100vw - 340px))",
            top: isTouchDevice
              ? `clamp(16px, ${hotspotAnchor.y > 0.5 ? "14%" : "52%"}, calc(100% - 340px))`
              : `clamp(24px, calc(${hotspotAnchor.y * 100}% - 140px), calc(100% - 340px))`,
            transform: isTouchDevice ? "translateX(-50%)" : undefined,
          }}
        >
          <p className="mb-1 text-[10px] font-medium tracking-[0.18em] text-amber-300/80" style={{ fontFamily: MONO }}>
            {activeHotspot.badge}
          </p>
          <h2 className="mb-3 text-lg font-bold tracking-[0.06em] text-white uppercase">
            {activeHotspot.title}
          </h2>
          <ul className="mb-3 space-y-1.5">
            {activeHotspot.features.map((feat) => (
              <li key={feat.label} className="rounded border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] leading-snug text-slate-200">
                <span className="font-semibold text-amber-200">{feat.label}: </span>
                <span className="text-slate-300">{feat.detail}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] leading-relaxed text-slate-300/90">
            {activeHotspot.story}
          </p>
        </aside>
      )}
      <div ref={titleRef} className="pointer-events-none absolute inset-0 flex items-center justify-center px-[6%] text-center">
        <h1 className="inline-block font-extrabold leading-none tracking-[-0.02em]" style={{ fontFamily: SANS, fontSize: "clamp(30px, 7vw, 96px)", color: palette.text, textShadow: "0 4px 30px rgba(0,0,0,0.55)", willChange: "transform, filter, opacity" }}>
          {title}
        </h1>
      </div>
      <div ref={hintRef} className="pointer-events-none absolute bottom-[clamp(20px,6vh,48px)] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 transition-opacity duration-[400ms]" style={{ color: palette.muted, fontFamily: SANS, fontSize: "clamp(10px, 1.4vw, 12px)", fontWeight: 600, letterSpacing: "0.3em" }}>
        <span>{scrollHint}</span>
        <ArrowDown aria-hidden="true" size={18} strokeWidth={1.5} className="animate-bounce" />
      </div>
      <button type="button" onClick={handleSkip} className="absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold opacity-0 transition-opacity focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ fontFamily: SANS, color: palette.text, background: "rgba(5,7,13,0.7)", letterSpacing: "0.08em" }}>
        {skipLabel}
      </button>
      <div ref={chapterRef} aria-live="off" className="pointer-events-none absolute bottom-[clamp(14px,2.5vw,24px)] left-[clamp(14px,2.5vw,28px)] z-[2] tracking-[0.18em]" style={{ fontFamily: MONO, fontSize: "clamp(10px, 1.1vw, 12px)", color: palette.muted, textShadow: "0 2px 12px rgba(0,0,0,0.75)" }}>
        01 // AIRLOCK DEPRESSURIZATION
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5" style={{ background: "rgba(255,255,255,0.12)" }}>
        <div ref={barRef} className="h-full w-full origin-left" style={{ background: palette.bar, transform: "scaleX(0)" }} />
      </div>
      {signature && (
        <span className="absolute bottom-[clamp(10px,2vw,18px)] right-[clamp(12px,2.5vw,24px)] z-[2] font-medium" style={{ fontFamily: SANS, fontSize: "clamp(11px, 1.4vw, 13px)", color: palette.muted }}>
          by <a href={signature.url} target="_blank" rel="noopener noreferrer" className="no-underline" style={{ color: "inherit" }}>{signature.name}</a>
        </span>
      )}
    </div>
  )

  return (
    <>
      {/* ── Flash-Warp Transition Overlay ── */}
      {isWarping && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[60]"
          style={{
            background: "radial-gradient(circle at 35% 55%, rgba(255,255,255,0.98), rgba(165,243,252,0.92) 45%, rgba(248,250,252,1) 100%)",
            animation: "airlock-breathe 0.4s ease-out forwards",
            opacity: 1,
          }}
        />
      )}
      {/* ── Preloader overlay ─────────────────────────────────────────────
          FIX: pointerEvents switches to "none" the moment isLoaded becomes true
          so wheel/touch events reach the page immediately — no 500ms gap. */}
      {loaderVisible && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black"
          style={{
            opacity: isLoaded ? 0 : 1,
            transition: "opacity 0.5s ease",
            // KEY FIX: drop pointer-events instantly when loaded, not after fade
            pointerEvents: isLoaded ? "none" : "all",
            fontFamily: MONO,
          }}
          aria-live="polite"
          role="status"
        >
          <div className="mb-8 h-2 w-2 rounded-full" style={{ background: "rgba(255,255,255,0.6)", animation: "pulse 1.4s ease-in-out infinite" }} />
          <p className="mb-2" style={{ color: "rgba(255,255,255,0.45)", fontSize: "clamp(9px, 1.2vw, 11px)", letterSpacing: "0.3em", textTransform: "uppercase" }}>
            Loading high-resolution telemetry...
          </p>
          <p className="mb-6" style={{ color: "rgba(255,255,255,0.9)", fontSize: "clamp(14px, 2vw, 20px)", letterSpacing: "0.18em" }}>
            AIRLOCK SYSTEMS CALIBRATING&nbsp;//&nbsp;{loadProgress}%
          </p>
          <div className="w-[clamp(220px,40vw,480px)] overflow-hidden rounded-full" style={{ height: "2px", background: "rgba(255,255,255,0.12)" }}>
            <div
              className="h-full origin-left rounded-full"
              style={{
                background: "linear-gradient(90deg, rgba(255,255,255,0.4), rgba(255,255,255,0.95))",
                transform: `scaleX(${loadProgress / 100})`,
                transition: "transform 0.15s ease-out",
              }}
            />
          </div>
          <p className="mt-5" style={{ color: "rgba(255,255,255,0.28)", fontSize: "clamp(9px, 1vw, 10px)", letterSpacing: "0.22em" }}>
            {isTouchDevice
              ? (isPortrait ? "608×1080 · PORTRAIT" : "1280×720 · LANDSCAPE")
              : "1920×1080 · WIDESCREEN"}
          </p>
        </div>
      )}

      {/* ── Hero (runway wrapper on touch devices for native sticky scroll) ── */}
      {isTouchDevice ? (
        <div ref={runwayRef} className="relative w-full" style={{ height: "480vh" }}>
          {heroInner}
        </div>
      ) : (
        heroInner
      )}
    </>
  )
}
