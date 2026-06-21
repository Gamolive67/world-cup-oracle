import { createBrowserRouter, Outlet } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import AppShell from '@/components/common/AppShell'

/* Lazy-loaded pages — code split per route */
const LandingPage      = lazy(() => import('@/pages/LandingPage'))
const ChatPage         = lazy(() => import('@/pages/ChatPage'))
const PublicTwinPage   = lazy(() => import('@/pages/PublicTwinPage'))
const PredictionHistory= lazy(() => import('@/pages/PredictionHistory'))

/* Minimal loader while lazy chunks fetch */
function PageLoader() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: 'var(--bg-base)',
      color: 'var(--text-tertiary)',
      fontFamily: 'var(--font-mono)',
      fontSize: '12px',
      letterSpacing: '0.1em',
    }}>
      LOADING...
    </div>
  )
}

function SuspenseWrapper() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  )
}

export const router = createBrowserRouter([
  /* Public routes — no wallet required */
  {
    element: <SuspenseWrapper />,
    children: [
      {
        path: '/twin/:blobId',
        element: <PublicTwinPage />,
      },
    ],
  },
  /* App shell routes — wallet optional but encouraged */
  {
    element: (
      <AppShell>
        <SuspenseWrapper />
      </AppShell>
    ),
    children: [
      {
        path: '/',
        element: <LandingPage />,
      },
      {
        path: '/chat',
        element: <ChatPage />,
      },
      {
        path: '/history',
        element: <PredictionHistory />,
      },
    ],
  },
])
