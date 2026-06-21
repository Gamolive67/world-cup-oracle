/* ============================================================
   useRoast — Roast bundle lifecycle hook
   Mirrors useOracle's staleness pattern: fetches once per
   (walletAddress, sessionCount) pair when currentMode === 'roast'.
   ============================================================ */

import { useEffect, useRef, useState } from 'react'
import { useChatStore } from '@/stores/chatStore'
import { getRoastBundle } from '@/lib/memory/receipt-engine'
import type { RoastBundle } from '@/types/memory.types'

export interface UseRoastReturn {
  roastBundle: RoastBundle | null
  isLoadingRoast: boolean
}

export function useRoast(walletAddress: string, sessionCount: number): UseRoastReturn {
  const currentMode = useChatStore((s) => s.currentMode)

  const [roastBundle, setRoastBundle] = useState<RoastBundle | null>(null)
  const [isLoadingRoast, setIsLoadingRoast] = useState(false)

  const lastFetchedWallet = useRef<string>('')
  const lastFetchedSessionCount = useRef<number>(-1)

  useEffect(() => {
    if (currentMode !== 'roast') return
    if (!walletAddress) return

    const sameWallet = lastFetchedWallet.current === walletAddress
    const sameSession = lastFetchedSessionCount.current === sessionCount
    if (sameWallet && sameSession) return

    lastFetchedWallet.current = walletAddress
    lastFetchedSessionCount.current = sessionCount
    setIsLoadingRoast(true)

    void getRoastBundle(walletAddress, sessionCount)
      .then(setRoastBundle)
      .catch((err) => {
        console.error('[useRoast] getRoastBundle failed', err)
        setRoastBundle(null)
      })
      .finally(() => setIsLoadingRoast(false))
  }, [currentMode, walletAddress, sessionCount])

  return { roastBundle, isLoadingRoast }
}
