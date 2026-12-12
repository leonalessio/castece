import { useEffect } from 'react'

/** Keeps the screen on while `active` (Screen Wake Lock API, where supported). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false

    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const sentinel = await navigator.wakeLock.request('screen')
        if (stopped) void sentinel.release()
        else lock = sentinel
      } catch {
        // Refused (battery saver, unsupported context): the game still works.
      }
    }
    // The browser drops the lock when the page is hidden; take it again on return.
    const onVisibility = () => void request()

    void request()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisibility)
      void lock?.release().catch(() => {})
    }
  }, [active])
}
