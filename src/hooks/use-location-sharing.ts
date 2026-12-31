import { useEffect, useRef } from 'react'
import { attendanceApi } from '@/api/attendance.api'
import { getCurrentLocation } from '@/lib/geo'
import { useTodayAttendance } from './queries/use-attendance'

const PING_INTERVAL_MS = 20 * 60 * 1000

/**
 * While the signed-in employee is checked in (and hasn't checked out), sends a
 * location ping about every 20 minutes so their manager can see where they are.
 *
 * This is a browser PWA: it can only report location while the CRM tab/app is
 * open and in the foreground. It cannot track in the background (app closed /
 * phone locked) — that needs a native app. Pings are skipped while the tab is
 * hidden and resume when it comes back.
 */
export function useLocationSharingBridge() {
  const { data: today } = useTodayAttendance()
  const active = !!today?.checkInAt && !today?.checkOutAt
  const sendingRef = useRef(false)
  const lastSentRef = useRef(0)

  useEffect(() => {
    if (!active) return
    let cancelled = false

    async function ping() {
      if (sendingRef.current) return
      if (typeof document !== 'undefined' && document.hidden) return
      sendingRef.current = true
      try {
        const loc = await getCurrentLocation()
        if (cancelled || !loc) return
        await attendanceApi
          .recordLocation({ lat: loc.lat, lng: loc.lng, accuracy: loc.accuracy })
          .then(() => {
            lastSentRef.current = Date.now()
          })
          .catch(() => {
            // Best-effort: a failed ping (offline, checked out elsewhere) must never disrupt the app.
          })
      } finally {
        sendingRef.current = false
      }
    }

    const kickoff = setTimeout(ping, 3_000)
    const interval = setInterval(ping, PING_INTERVAL_MS)
    const onVisibility = () => {
      if (!document.hidden && Date.now() - lastSentRef.current >= PING_INTERVAL_MS) ping()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      clearTimeout(kickoff)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [active])
}
