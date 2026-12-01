import { useCallback, useEffect, useState } from "react"
import Demo from "./demo"
import LunarLineFollower from "./pages/LunarLineFollower"

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/",
  )

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, "", to)
    }
    setPathname(to)
    window.scrollTo(0, 0)
  }, [])

  if (pathname === "/events/lunar-line-follower") {
    return <LunarLineFollower onNavigate={navigate} />
  }

  return <Demo onNavigate={navigate} />
}
