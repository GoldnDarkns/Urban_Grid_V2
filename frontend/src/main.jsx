import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Suppress Three.js warnings about multiple instances (we use both npm three and CDN threejs-components)
if (typeof window !== 'undefined') {
  window.__THREE_DEVTOOLS__ = { dispatchEvent: () => {} };
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
