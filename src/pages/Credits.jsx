import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, fmtNum } from '../utils/api'
import { useToast } from '../context/ToastContext'
import Layout from '../components/Layout'

function fmtRelative(d) {
  if(!d) return '—'
  const s=Math.round((Date.now()-new Date(d))/1000)
  if(s<60) return 'just now'
  if(s<3600) return Math.floor(s/60)+'m ago'
  if(s<86400) return Math.floor(s/3600)+'h ago'
  return Math.floor(s/86400)+'d ago'
}
function fmtDate(iso) {
  if(!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
}
function maskPhone(mobile) {
  const m=String(mobile||'').replace(/\D/g,'').slice(-10)
  if(m.length<6) return mobile
  return '+91 '+m.slice(0,2)+'X'.repeat(m.length-6)+m.slice(-4)
}

export default function Credits() {
  const toast = useToast()
  const navigate = useNavigate()
  const [tab, setTab] = useState('customer')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({burned:0,tryons:0,balance:0,customers:0})
  const [breakdown, setBreakdown] = useState({low:0,medium:0,high:0,lowCount:0,medCount:0,hiCount:0})
  const [usage, setUsage] = useState([])
  const [history, setHistory] = useState([])
  const [agents, setAgents] = useState([])
  const [agentsMap, setAgentsMap] = useState({})
  const [phoneSearch, setPhoneSearch] = useState('')
  const [agentFilter, setAgentFilter] = useState('')
  const [histAgentFilter, setHistAgentFilter] = useState('')
  const [histQFilter, setHistQFilter] = useState('')

  useEffect(() => {
    // Match HTML: Promise.all([/credits/usage, /credits/balance, /agents])
    Promise.all([
      apiFetch('/credits/usage'),
      apiFetch('/credits/balance'),
      apiFetch('/agents'),
    ]).then(([u, balRes, ag]) => {
      // balance from /credits/balance: { credits, total_burned, total_tryons, ... }
      const bal = Number(balRes?.credits)||0
      const burned = Number(balRes?.total_burned)||0
      const tryons = Number(balRes?.total_tryons)||0
      const customers = Array.isArray(u.by_customer) ? u.by_customer.length : 0
      setStats({burned, tryons, balance:bal, customers})

      const by = u.by_quality || {}
      setBreakdown({
        low:      (by.low?.credits    || (by.low?.count   ||0)*1),
        medium:   (by.medium?.credits || (by.medium?.count||0)*2),
        high:     (by.high?.credits   || (by.high?.count  ||0)*3),
        lowCount:  by.low?.count    || 0,
        medCount:  by.medium?.count || 0,
        hiCount:   by.high?.count   || 0,
      })
      setUsage(u.by_customer || [])
      const agList = Array.isArray(ag)?ag:(ag.agents||[])
      setAgents(agList)
      const map = {}
      agList.forEach(a => { map[a._id] = a })
      setAgentsMap(map)
    }).catch(e=>toast(e.message,'error')).finally(()=>setLoading(false))
  }, [])

  useEffect(() => {
    if (tab==='history') {
      apiFetch('/credits/burns-history?limit=50').then(d=>setHistory(d.burns||d.history||d||[])).catch(()=>{})
    }
  }, [tab])

  const filteredUsage = usage.filter(r => {
    if (phoneSearch && !String(r.mobile||'').includes(phoneSearch.replace(/\D/g,''))) return false
    if (agentFilter && r.agent_id!==agentFilter) return false
    return true
  })

  const filteredHistory = history.filter(r => {
    if (histAgentFilter && r.agent_id!==histAgentFilter) return false
    if (histQFilter && r.quality!==histQFilter) return false
    return true
  })

  const qPill = (q) => {
    const map = {low:{label:'🟢 Standard',bg:'rgba(74,222,128,.1)',color:'#16a34a',border:'1px solid rgba(74,222,128,.25)'},medium:{label:'🟡 Balanced',bg:'rgba(250,204,21,.1)',color:'#ca8a04',border:'1px solid rgba(250,204,21,.25)'},high:{label:'🔴 Premium',bg:'rgba(248,113,113,.1)',color:'#dc2626',border:'1px solid rgba(248,113,113,.25)'}}
    const s=map[q]||{label:q,bg:'var(--surface-3)',color:'var(--text-3)',border:'1px solid var(--border)'}
    return <span style={{display:'inline-flex',alignItems:'center',gap:3,fontSize:'10.5px',fontWeight:700,padding:'2px 7px',borderRadius:20,whiteSpace:'nowrap',background:s.bg,color:s.color,border:s.border}}>{s.label}</span>
  }

  return (
    <Layout title="Credits & Usage">
      <div className="content" style={{maxWidth:1100}}>
        <style>{`
          .overview-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:20px}
          .ov-stat{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:18px 20px;box-shadow:var(--sh-sm);transition:var(--t)}
          .ov-stat:hover{box-shadow:var(--sh);transform:translateY(-1px)}
          .ov-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);margin-bottom:8px;display:flex;align-items:center;gap:5px}
          .ov-value{font-family:var(--mono);font-size:30px;font-weight:800;letter-spacing:-.04em;line-height:1;margin-bottom:4px}
          .ov-sub{font-size:12px;color:var(--text-3)}
          .credit-tiers-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
          .credit-tier-card{border-radius:14px;padding:18px 16px;display:flex;flex-direction:column;gap:8px;border:1.5px solid var(--border)}
          .tier-header{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
          .tier-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0;display:block}
          .tier-name{font-size:14px;font-weight:800;flex:1}
          .tier-credit-badge{padding:2px 8px;border-radius:20px;font-size:11px;font-weight:700}
          .tier-desc{font-size:12.5px;color:var(--text-2);line-height:1.5}
          .tier-time{font-size:12px;font-weight:600}
          .proc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
          .proc-card{background:var(--surface-2);border:1px solid var(--border);border-radius:14px;padding:20px 16px;text-align:center}
          .proc-plan{font-size:12px;font-weight:700;color:var(--text-3);text-transform:uppercase;letter-spacing:.07em;margin-bottom:10px}
          .proc-time{font-size:40px;font-weight:800;font-family:var(--mono);letter-spacing:-.04em;line-height:1;color:var(--text)}
          .proc-unit{font-size:12px;color:var(--text-3);margin-bottom:8px}
          .proc-badge{display:inline-flex;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700}
          .tab-bar{display:flex;gap:6px;margin-bottom:20px;background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:5px;width:fit-content}
          .tab-btn{padding:8px 18px;border-radius:9px;border:none;background:none;font-size:13px;font-weight:600;cursor:pointer;font-family:var(--font);color:var(--text-2);transition:var(--t);display:flex;align-items:center;gap:6px}
          .tab-btn.active{background:var(--surface);color:var(--accent);box-shadow:var(--sh-sm);border:1px solid var(--border-md)}
          .usage-table{width:100%;border-collapse:collapse}
          .usage-table th{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);padding:11px 16px;border-bottom:1.5px solid var(--border-md);text-align:left;background:var(--surface-2);white-space:nowrap}
          .usage-table td{padding:13px 16px;font-size:13px;color:var(--text);border-bottom:1px solid var(--border);vertical-align:middle}
          .usage-table tr:last-child td{border-bottom:none}
          .usage-table tr:hover td{background:var(--surface-2)}
          .filter-toolbar{display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap}
          .filter-search{display:flex;align-items:center;gap:8px;background:var(--surface);border:1.5px solid var(--border);border-radius:10px;padding:0 12px;height:36px;flex:1;min-width:200px}
          .filter-search input{flex:1;background:none;border:none;outline:none;font-size:12.5px;color:var(--text);font-family:var(--font)}
          .filter-select{height:36px;padding:0 28px 0 12px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface);font-size:12.5px;font-weight:600;color:var(--text-2);cursor:pointer;outline:none;font-family:var(--font);appearance:none}
          .ai-disclaimer{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;background:var(--amber-dim);border:1px solid var(--amber-border);border-radius:12px;font-size:12.5px;color:var(--text-2);line-height:1.65}
          @media(max-width:900px){.overview-stats{grid-template-columns:repeat(2,1fr)}.credit-tiers-grid,.proc-grid{grid-template-columns:1fr}}
          @media(max-width:600px){.overview-stats{grid-template-columns:1fr 1fr}}
        `}</style>

        {/* Page header */}
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:16,marginBottom:22,flexWrap:'wrap'}}>
          <div>
            <h1 style={{fontSize:22,fontWeight:800,letterSpacing:'-.04em',marginBottom:4}}>Credits &amp; Usage</h1>
            <p style={{fontSize:13,color:'var(--text-2)'}}>Monitor your credit balance, usage history, and per-customer try-on stats.</p>
          </div>
          <button onClick={()=>navigate('/payments')} style={{display:'inline-flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:12,background:'linear-gradient(135deg,var(--accent),var(--accent-3))',color:'#fff',fontSize:'13.5px',fontWeight:700,border:'none',cursor:'pointer',boxShadow:'0 4px 14px rgba(124,111,255,.3)',fontFamily:'var(--font)'}}>
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            Top Up Credits
          </button>
        </div>

        {/* Overview stats */}
        <div className="overview-stats">
          <div className="ov-stat">
            <div className="ov-label"><svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> Total Burned</div>
            <div className="ov-value" style={{color:'#ef4444'}}>{loading?'—':stats.burned.toLocaleString('en-IN')}</div>
            <div className="ov-sub">credits used all time</div>
          </div>
          <div className="ov-stat">
            <div className="ov-label"><svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg> Total Try-Ons</div>
            <div className="ov-value">{loading?'—':stats.tryons.toLocaleString('en-IN')}</div>
            <div className="ov-sub">including deleted ones</div>
          </div>
          <div className="ov-stat">
            <div className="ov-label"><svg width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth="2.5" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> Current Balance</div>
            <div className="ov-value" style={{color:'var(--accent)'}}>{loading?'—':stats.balance.toLocaleString('en-IN')}</div>
            <div className="ov-sub">credits · expires end of month</div>
          </div>
          <div className="ov-stat">
            <div className="ov-label"><svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg> Unique Customers</div>
            <div className="ov-value">{loading?'—':stats.customers}</div>
            <div className="ov-sub">who used try-on</div>
          </div>
        </div>

        {/* How Credits Work */}
        <div className="card" style={{marginBottom:20}}>
          <div className="card-header">
            <div className="card-title">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              How Credits Work
            </div>
          </div>
          <div className="card-body" style={{display:'flex',flexDirection:'column',gap:18}}>
            <div>
              <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'var(--text-3)',marginBottom:10}}>Quality Tiers — Credits Per Try-On</div>
              <div className="credit-tiers-grid">
                <div className="credit-tier-card" style={{background:'rgba(74,222,128,.04)',borderColor:'rgba(74,222,128,.25)'}}>
                  <div className="tier-header"><span className="tier-dot" style={{background:'#4ade80'}}/><span className="tier-name" style={{color:'#16a34a'}}>Standard Quality</span><span className="tier-credit-badge" style={{background:'rgba(74,222,128,.15)',color:'#16a34a'}}>1 credit</span></div>
                  <div className="tier-desc">Fast, lightweight try-on. Great for quick previews and high-volume customers.</div>
                  <div className="tier-time" style={{color:'#16a34a'}}>⏱ ~1 minute</div>
                </div>
                <div className="credit-tier-card" style={{background:'rgba(250,204,21,.04)',borderColor:'rgba(250,204,21,.3)'}}>
                  <div className="tier-header"><span className="tier-dot" style={{background:'#facc15'}}/><span className="tier-name" style={{color:'#ca8a04'}}>Balanced Quality</span><span className="tier-credit-badge" style={{background:'rgba(250,204,21,.15)',color:'#ca8a04'}}>2 credits</span></div>
                  <div className="tier-desc">Best of both worlds. Sharper fabric detail and skin tone accuracy. Ideal for most boutiques.</div>
                  <div className="tier-time" style={{color:'#ca8a04'}}>⏱ ~45 seconds</div>
                </div>
                <div className="credit-tier-card" style={{background:'rgba(248,113,113,.04)',borderColor:'rgba(248,113,113,.25)'}}>
                  <div className="tier-header"><span className="tier-dot" style={{background:'#f87171'}}/><span className="tier-name" style={{color:'#dc2626'}}>Premium Studio</span><span className="tier-credit-badge" style={{background:'rgba(248,113,113,.15)',color:'#dc2626'}}>3 credits</span></div>
                  <div className="tier-desc">Studio-grade output. Maximum face fidelity, fabric micro-detail, and colour accuracy.</div>
                  <div className="tier-time" style={{color:'#dc2626'}}>⏱ ~35 seconds</div>
                </div>
              </div>
            </div>
            <div>
              <div style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'var(--text-3)',marginBottom:10}}>Processing Speed by Plan</div>
              <div className="proc-grid">
                <div className="proc-card"><div className="proc-plan">⚡ Standard Plan</div><div className="proc-time">~1</div><div className="proc-unit">minute</div><div className="proc-badge" style={{background:'rgba(74,222,128,.1)',color:'#16a34a'}}>Queue-based</div></div>
                <div className="proc-card"><div className="proc-plan">🚀 Pro Store Plan</div><div className="proc-time">~45</div><div className="proc-unit">seconds</div><div className="proc-badge" style={{background:'var(--accent-dim)',color:'var(--accent)'}}>Faster priority</div></div>
                <div className="proc-card"><div className="proc-plan">🎬 Studio Premium</div><div className="proc-time">~35</div><div className="proc-unit">seconds</div><div className="proc-badge" style={{background:'rgba(250,204,21,.1)',color:'#ca8a04'}}>Dedicated infra</div></div>
              </div>
            </div>
            <div className="ai-disclaimer">
              <span style={{fontSize:18,flexShrink:0}}>⚠️</span>
              <div><strong>AI-generated try-ons are approximate previews.</strong> Results may not perfectly reproduce every fabric texture, colour shade, or outfit detail. Skin tone, face shape, and clothing drape are rendered to a high standard, but <strong>minor variations are possible.</strong></div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8,padding:'10px 14px',background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:12,fontSize:'12.5px',color:'var(--text-2)'}}>
              <span style={{fontSize:16}}>💳</span>
              <span>Top-up packs from <strong style={{color:'var(--text)'}}>₹1,999 for 500 credits</strong>. Credits <strong style={{color:'#ef4444'}}>expire at end of billing month</strong>. <button onClick={()=>navigate('/payments')} style={{color:'var(--accent)',fontWeight:600,background:'none',border:'none',cursor:'pointer',fontFamily:'var(--font)',padding:0,fontSize:'12.5px'}}>Buy credits →</button></span>
            </div>
          </div>
        </div>

        {/* Credits by Quality Tier */}
        <div className="card" style={{marginBottom:20}}>
          <div className="card-header">
            <div className="card-title">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              Credits by Quality Tier
            </div>
            <span className="badge badge-accent">All time</span>
          </div>
          <div className="card-body" style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16}}>
            <div style={{textAlign:'center'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#16a34a',textTransform:'uppercase',letterSpacing:'.07em',marginBottom:8}}>🟢 Standard</div>
              <div style={{fontFamily:'var(--mono)',fontSize:28,fontWeight:800,color:'#16a34a',lineHeight:1}}>{loading?'—':breakdown.low}</div>
              <div style={{fontSize:'11.5px',color:'var(--text-3)',marginTop:4}}>{breakdown.lowCount} try-ons · 1 cr each</div>
            </div>
            <div style={{textAlign:'center',borderLeft:'1px solid var(--border)',borderRight:'1px solid var(--border)'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#ca8a04',textTransform:'uppercase',letterSpacing:'.07em',marginBottom:8}}>🟡 Balanced</div>
              <div style={{fontFamily:'var(--mono)',fontSize:28,fontWeight:800,color:'#ca8a04',lineHeight:1}}>{loading?'—':breakdown.medium}</div>
              <div style={{fontSize:'11.5px',color:'var(--text-3)',marginTop:4}}>{breakdown.medCount} try-ons · 2 cr each</div>
            </div>
            <div style={{textAlign:'center'}}>
              <div style={{fontSize:11,fontWeight:700,color:'#dc2626',textTransform:'uppercase',letterSpacing:'.07em',marginBottom:8}}>🔴 Premium Studio</div>
              <div style={{fontFamily:'var(--mono)',fontSize:28,fontWeight:800,color:'#dc2626',lineHeight:1}}>{loading?'—':breakdown.high}</div>
              <div style={{fontSize:'11.5px',color:'var(--text-3)',marginTop:4}}>{breakdown.hiCount} try-ons · 3 cr each</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tab-bar">
          <button className={`tab-btn${tab==='customer'?' active':''}`} onClick={()=>setTab('customer')}>
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>
            By Customer
          </button>
          <button className={`tab-btn${tab==='history'?' active':''}`} onClick={()=>setTab('history')}>
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Full Burn History
          </button>
        </div>

        {/* By Customer view */}
        {tab==='customer'&&(
          <>
            <div className="filter-toolbar">
              <div className="filter-search">
                <svg width="14" height="14" fill="none" stroke="var(--text-3)" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                <input placeholder="Filter by mobile number…" value={phoneSearch} onChange={e=>setPhoneSearch(e.target.value)}/>
              </div>
              <select className="filter-select" value={agentFilter} onChange={e=>setAgentFilter(e.target.value)}>
                <option value="">All Agents</option>
                {agents.map(a=><option key={a._id} value={a._id}>{a.agent_name||a.business_name}</option>)}
              </select>
              <span style={{fontSize:'12.5px',color:'var(--text-3)',whiteSpace:'nowrap'}}>{filteredUsage.length} customer{filteredUsage.length!==1?'s':''}</span>
            </div>
            <div className="card">
              <div style={{overflowX:'auto'}}>
                {loading?(
                  <div style={{padding:20,display:'flex',flexDirection:'column',gap:8}}>{[0,1,2,3].map(i=><div key={i} className="skel" style={{height:48,borderRadius:8,opacity:1-i*.15}}/>)}</div>
                ):filteredUsage.length===0?(
                  <div style={{textAlign:'center',padding:'52px 24px',color:'var(--text-3)'}}><div style={{fontSize:42,marginBottom:12,opacity:.5}}>⚡</div><div style={{fontSize:'14.5px',fontWeight:700,color:'var(--text-2)',marginBottom:6}}>No usage data yet</div><div style={{fontSize:13,lineHeight:1.6}}>Credit burns will appear here once customers start generating try-ons.</div></div>
                ):(
                  <table className="usage-table">
                    <thead><tr><th>Customer (Mobile)</th><th>Agent</th><th>Total Credits</th><th>Try-Ons</th><th>Quality Breakdown</th><th>Last Active</th></tr></thead>
                    <tbody>
                      {filteredUsage.map((r,i)=>(
                        <tr key={i}>
                          <td style={{fontFamily:'var(--mono)',fontSize:'12.5px',fontWeight:600}}>{maskPhone(r.mobile||r.phone||'')}</td>
                          <td>
                            <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'3px 9px',borderRadius:20,fontSize:11,fontWeight:600,background:'var(--surface-2)',border:'1px solid var(--border)'}}>
                              {agentsMap[r.agent_id]?.agent_name || r.agent_name || '—'}
                            </span>
                          </td>
                          <td style={{fontFamily:'var(--mono)',fontWeight:800,fontSize:14,color:'var(--accent)'}}>-{r.credits_used||0}</td>
                          <td style={{fontFamily:'var(--mono)',fontWeight:700}}>{r.tryon_count||0}</td>
                          <td>
                            <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                              {r.q_low>0&&<span style={{fontSize:10,padding:'2px 6px',borderRadius:20,background:'rgba(74,222,128,.1)',color:'#16a34a',border:'1px solid rgba(74,222,128,.25)',fontWeight:700}}>{r.q_low} · {(r.q_low||0)*1} cr</span>}
                              {r.q_medium>0&&<span style={{fontSize:10,padding:'2px 6px',borderRadius:20,background:'rgba(250,204,21,.1)',color:'#ca8a04',border:'1px solid rgba(250,204,21,.25)',fontWeight:700}}>{r.q_medium} · {(r.q_medium||0)*2} cr</span>}
                              {r.q_high>0&&<span style={{fontSize:10,padding:'2px 6px',borderRadius:20,background:'rgba(248,113,113,.1)',color:'#dc2626',border:'1px solid rgba(248,113,113,.25)',fontWeight:700}}>{r.q_high} · {(r.q_high||0)*3} cr</span>}
                              {!r.q_low&&!r.q_medium&&!r.q_high&&qPill(r.quality)}
                            </div>
                          </td>
                          <td style={{fontSize:'11.5px',color:'var(--text-3)'}}>{fmtRelative(r.last_active||r.updated_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        )}

        {/* Full Burn History view */}
        {tab==='history'&&(
          <>
            <div className="filter-toolbar">
              <select className="filter-select" value={histAgentFilter} onChange={e=>setHistAgentFilter(e.target.value)}>
                <option value="">All Agents</option>
                {agents.map(a=><option key={a._id} value={a._id}>{a.agent_name||a.business_name}</option>)}
              </select>
              <select className="filter-select" value={histQFilter} onChange={e=>setHistQFilter(e.target.value)}>
                <option value="">All Qualities</option>
                <option value="low">🟢 Standard</option>
                <option value="medium">🟡 Balanced</option>
                <option value="high">🔴 Premium Studio</option>
              </select>
            </div>
            <div className="card">
              <div style={{overflowX:'auto'}}>
                {filteredHistory.length===0?(
                  <div style={{textAlign:'center',padding:'52px 24px',color:'var(--text-3)'}}><div style={{fontSize:42,marginBottom:12,opacity:.5}}>🕐</div><div style={{fontSize:'14.5px',fontWeight:700,color:'var(--text-2)',marginBottom:6}}>No burn history yet</div></div>
                ):(
                  <table className="usage-table">
                    <thead><tr><th>Date</th><th>Customer</th><th>Agent</th><th>Quality</th><th>Credits</th><th>Balance After</th></tr></thead>
                    <tbody>
                      {filteredHistory.map((h,i)=>(
                        <tr key={i}>
                          <td style={{fontSize:'11.5px',color:'var(--text-3)'}}>{fmtDate(h.created_at)}</td>
                          <td style={{fontFamily:'var(--mono)',fontSize:'12.5px',fontWeight:600}}>{maskPhone(h.mobile||'')}</td>
                          <td>{agentsMap[h.agent_id]?.agent_name||'—'}</td>
                          <td>{qPill(h.quality)}</td>
                          <td style={{fontFamily:'var(--mono)',fontWeight:800,color:'#ef4444'}}>-{h.credits||h.amount||0}</td>
                          <td style={{fontFamily:'var(--mono)',fontWeight:700}}>{h.balance_after||'—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  )
}
