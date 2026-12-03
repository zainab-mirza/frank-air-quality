import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import DevMotionBadge from './components/DevMotionBadge.jsx'
import { initDevMotionOverride } from './utils/devMotionOverride.js'

// DEV only (dead code in production): ?devMotion=force overrides the system reduced-motion setting.
if (import.meta.env.DEV) initDevMotionOverride()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    {import.meta.env.DEV && <DevMotionBadge />}
  </StrictMode>,
)
