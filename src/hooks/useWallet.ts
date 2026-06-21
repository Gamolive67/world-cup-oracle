/* ============================================================
   useWallet — Sui wallet abstraction hook
   Wraps @mysten/dapp-kit primitives into a clean interface.
   Also drives MemWal initialization when wallet connects.
   ============================================================ */

import { useCallback } from 'react'
import {
  useCurrentAccount,
  useConnectWallet,
  useDisconnectWallet,
  useWallets,
} from '@mysten/dapp-kit'
import { useUserStore } from '@/stores/userStore'
import { useChatStore } from '@/stores/chatStore'
import { useMemoryStore } from '@/stores/memoryStore'
import { initializeMemWal, destroyClient } from '@/lib/memory/memwal-client'

/* ── Short address helper ── */
function shortenAddress(address: string): string {
  if (address.length <= 12) return address
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

/* ── Hook ── */

export interface UseWalletReturn {
  address: string | null
  shortAddress: string | null
  isConnected: boolean
  network: 'mainnet' | 'testnet' | 'unknown'
  connect: () => void
  disconnect: () => void
  isConnecting: boolean
}

export function useWallet(): UseWalletReturn {
  const account        = useCurrentAccount()
  const wallets        = useWallets()
  const { mutate: connectMutate,    isPending: isConnecting } = useConnectWallet()
  const { mutate: disconnectMutate } = useDisconnectWallet()

  /* Store actions */
  const setAddress   = useUserStore((s) => s.setAddress)
  const storeDisconnect = useUserStore((s) => s.disconnect)
  const resetChat    = useChatStore((s) => s.reset)
  const resetMemory  = useMemoryStore((s) => s.reset)
  const setMemWalHealth = useMemoryStore((s) => s.setMemWalHealth)

  const connect = useCallback(() => {
    /* Prefer Sui Wallet; fall back to first available */
    const target =
      wallets.find((w) => w.name === 'Sui Wallet') ??
      wallets.find((w) => w.name.toLowerCase().includes('sui')) ??
      wallets[0]

    if (!target) {
      console.warn('[useWallet] No wallets available')
      return
    }

    connectMutate(
      { wallet: target },
      {
        onSuccess: async () => {
          /* dapp-kit doesn't surface the address from connectMutate directly —
             we read it from useCurrentAccount in the next render cycle.
             We use a brief tick to let React update. */
          setTimeout(async () => {
            const addr = useCurrentAccount()?.address
            if (!addr) return

            setAddress(addr)

            /* Initialize MemWal — non-blocking, errors handled internally */
            const ready = await initializeMemWal()
            setMemWalHealth({
              isReady: ready,
              checkedAt: Date.now(),
              ...(ready ? {} : { error: 'MemWal unavailable — using local fallback' }),
            })
          }, 50)
        },
        onError: (err) => {
          console.error('[useWallet] connect failed', err)
        },
      }
    )
  }, [wallets, connectMutate, setAddress, setMemWalHealth])

  const disconnect = useCallback(() => {
    disconnectMutate()
    destroyClient()
    storeDisconnect()
    resetChat()
    resetMemory()
  }, [disconnectMutate, storeDisconnect, resetChat, resetMemory])

  /* Derive values from dapp-kit account */
  const address     = account?.address ?? null
  const shortAddress = address ? shortenAddress(address) : null
  const isConnected  = account !== null

  /* Network detection — dapp-kit doesn't expose this directly;
     we infer from environment or default to mainnet */
  const network: 'mainnet' | 'testnet' | 'unknown' = 'mainnet'

  return {
    address,
    shortAddress,
    isConnected,
    network,
    connect,
    disconnect,
    isConnecting,
  }
}
