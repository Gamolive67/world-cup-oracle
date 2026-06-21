/* ============================================================
   USER TYPES
   Wallet identity and session tracking.
   Zero imports from the rest of the codebase.
   ============================================================ */

/* Sui wallet connection state */
export interface WalletState {
  address: string | null
  isConnected: boolean
  network: 'mainnet' | 'testnet' | 'devnet' | 'unknown'
  shortAddress: string | null      // "0x1234...abcd"
}

/* User session metadata (persisted across sessions via MemWal + localStorage) */
export interface UserSession {
  walletAddress: string
  sessionId: string                // uuid per page load
  sessionCount: number             // total lifetime sessions
  firstSessionAt: number           // Unix ms
  lastSessionAt: number            // Unix ms
  memoryDepth: number              // 0–100 progress value (hits 100 at ~20 sessions)
  traitSignalCount: number         // total trait signals accumulated
  publicTwinBlobId: string | null  // latest Fan Twin card blob ID
}

/* App-level user store state shape */
export interface UserStoreState extends UserSession {
  // computed
  isConnected: boolean
  daysSinceFirst: number | null
  // actions (added in store definition)
}
