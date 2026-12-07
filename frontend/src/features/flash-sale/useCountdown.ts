import { useEffect, useState } from 'react'

export function useCountdown(targetIso: string | undefined) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!targetIso) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [targetIso])

  const remaining = targetIso ? Math.max(0, new Date(targetIso).getTime() - now) : 0
  const totalSeconds = Math.floor(remaining / 1000)
  return {
    remaining,
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

export const pad2 = (value: number) => String(value).padStart(2, '0')
