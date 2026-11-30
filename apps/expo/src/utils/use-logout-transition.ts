import { useCallback, useEffect, useRef, useState } from "react"

/** Unsubscribe private queries before revocation makes their next result an error. */
export function useLogoutTransition(
  isSignedIn: boolean,
  revokeSession: () => Promise<void>,
) {
  const [onQueriesPaused, setOnQueriesPaused] = useState<() => void>()
  const inFlight = useRef<Promise<void> | null>(null)

  // This effect runs after the commit in which useConvexAuth() becomes false.
  useEffect(() => onQueriesPaused?.(), [onQueriesPaused])
  useEffect(() => {
    if (!isSignedIn) setOnQueriesPaused(undefined)
  }, [isSignedIn])

  const signOut = useCallback(() => {
    if (!inFlight.current) {
      const paused = new Promise<void>((resolve) =>
        setOnQueriesPaused(() => resolve),
      )
      inFlight.current = paused.then(revokeSession).finally(() => {
        inFlight.current = null
      })
    }
    return inFlight.current
  }, [revokeSession])

  // Keep reads paused if revocation fails. The native account screen can retry.
  return { signOut, canAuthenticateConvex: isSignedIn && !onQueriesPaused }
}
