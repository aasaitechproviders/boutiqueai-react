/* utils/api.js — BoutiqueAI API helper (ES module) */

export const API = 'https://ekbg3nf6b6vr6i3ssxxni3g6ia0jwcwm.lambda-url.ap-southeast-2.on.aws'
export const SUBDOMAIN_BASE = 'boutiquesaas.aasaitech.in'

let sessionId = localStorage.getItem('ba_session') || (() => {
  const s = 'sess_' + Math.random().toString(36).slice(2)
  localStorage.setItem('ba_session', s)
  return s
})()

export function getToken()   { return localStorage.getItem('ba_token') || '' }
export function setToken(t)  { localStorage.setItem('ba_token', t) }
export function clearToken() { localStorage.removeItem('ba_token') }

function apiHeaders(auth = true) {
  const token = getToken()
  const h = { 'Content-Type': 'application/json', 'x-session-id': sessionId }
  if (auth && token) h['Authorization'] = 'Bearer ' + token
  return h
}

export async function apiFetch(path, opts = {}) {
  if (!opts.headers) opts.headers = apiHeaders()
  try {
    const res = await fetch(API + path, opts)
    if (res.status === 401) clearToken()
    const json = await res.json()
    return (json && json.success === true && json.data !== undefined) ? json.data : json
  } catch (e) {
    console.error('apiFetch', path, e)
    return { success: false, error: e.message, message: e.message }
  }
}

export function fmtNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
  if (n >= 1000) return (n / 1000).toFixed(0) + 'K'
  return String(n ?? 0)
}

export function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function fmtRelative(iso) {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60000) return 'just now'
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago'
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago'
  return Math.floor(diff / 86400000) + 'd ago'
}

export function toSlug(name) {
  return name.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')
}

export function agentUrl(agent) {
  if (!agent.published || !agent.slug) return null
  if (agent.custom_domain) return 'https://' + agent.custom_domain
  return 'https://' + agent.slug + '.' + SUBDOMAIN_BASE
}

export function agentUrlDisplay(agent) {
  if (!agent.published || !agent.slug) return 'Not published yet'
  if (agent.custom_domain) return agent.custom_domain
  return agent.slug + '.' + SUBDOMAIN_BASE
}

export function copyText(text, label = 'Copied!', showToast) {
  navigator.clipboard.writeText(text)
    .then(() => showToast && showToast(label, 'success'))
    .catch(() => {
      const ta = document.createElement('textarea')
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'
      document.body.appendChild(ta); ta.select(); document.execCommand('copy')
      ta.remove(); showToast && showToast(label, 'success')
    })
}

export function shareUrl(url, name, showToast) {
  if (navigator.share) { navigator.share({ title: name, url }).catch(() => {}) }
  else { copyText(url, 'Link copied!', showToast) }
}
