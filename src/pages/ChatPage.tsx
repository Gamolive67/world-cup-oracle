import { Link } from 'react-router-dom'
import { useUserStore } from '@/stores/userStore'
import { ChatContainer } from '@/components/chat/ChatContainer'
import { Button } from '@/components/common/Button'

/* ============================================================
   CHAT PAGE — Phase 3 final
   Wallet gate → ChatContainer (full agent UI).
   ============================================================ */

export default function ChatPage() {
  const isConnected = useUserStore((s) => s.isConnected)

  if (!isConnected) {
    return (
      <div className="chat-gate">
        <div className="chat-gate__inner">
          <div className="chat-gate__icon" aria-hidden="true">⚽</div>
          <h2 className="chat-gate__title">Connect to start</h2>
          <p className="chat-gate__desc">
            World Cup Oracle needs your wallet to build persistent memory across sessions.
            Your prediction DNA lives on Walrus — not a server.
          </p>
          <Link to="/">
            <Button variant="primary">Go back</Button>
          </Link>
        </div>
        <style>{`
          .chat-gate {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: var(--space-8);
          }
          .chat-gate__inner {
            text-align: center;
            max-width: 380px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: var(--space-4);
          }
          .chat-gate__icon { font-size: 48px; }
          .chat-gate__title { font-size: 20px; color: var(--text-primary); }
          .chat-gate__desc { font-size: 14px; color: var(--text-secondary); line-height: 1.6; }
        `}</style>
      </div>
    )
  }

  return <ChatContainer />
}
