import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App.jsx'

// Apply saved theme before first render
const saved = localStorage.getItem('ba_theme')
if (saved === 'dark') document.documentElement.setAttribute('data-theme', 'dark')

// Handle OAuth token in URL on any route
const params = new URLSearchParams(location.search)
const t = params.get('token')
if (t) {
  localStorage.setItem('ba_token', t)
  history.replaceState({}, '', location.pathname)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)
