import { createContext, useContext, useCallback, useRef } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const containerRef = useRef(null)

  const toast = useCallback((msg, type = 'info', duration = 3500) => {
    const icons = { success: '✓', error: '✕', info: 'ℹ' }
    const c = containerRef.current
    if (!c) return
    const el = document.createElement('div')
    el.className = `toast ${type}`
    el.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span>${msg}</span>`
    const dismiss = () => { clearTimeout(timer); el.classList.add('hiding'); setTimeout(() => el.remove(), 200) }
    el.onclick = dismiss
    c.appendChild(el)
    const timer = setTimeout(dismiss, duration)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div id="toast-container" ref={containerRef} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
