import { useState, useEffect, useRef, useCallback } from 'react'
import { apiFetch, fmtNum } from '../utils/api'
import { useToast } from '../context/ToastContext'
import Layout from '../components/Layout'

const LIMIT = 20

function maskPhone(mobile) {
  const m = String(mobile||'').replace(/\D/g,'').slice(-10)
  if (m.length < 6) return mobile
  return '+91 ' + m.slice(0,2) + 'X'.repeat(m.length-6) + m.slice(-4)
}
// rawPhone: unmasked full number for CSV export (admins need real numbers)
function rawPhone(mobile) {
  return String(mobile||'').replace(/\D/g,'').slice(-10)
}
function phoneInitial(mobile) { return String(mobile||'').replace(/\D/g,'').slice(-1)||'?' }
function fmtRelative(d) {
  if(!d) return ''
  const s=Math.round((Date.now()-new Date(d))/1000)
  if(s<60) return 'just now'
  if(s<3600) return Math.floor(s/60)+'m ago'
  if(s<86400) return Math.floor(s/3600)+'h ago'
  return Math.floor(s/86400)+'d ago'
}
function fmtDay(iso) {
  if(!iso) return ''
  return new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
}

function CustomerCard({ customer, agentsMap, onAlbum, onLightbox }) {
  const agent = customer.agent || agentsMap[customer.agent_id] || null
  const agentName = agent ? (agent.agent_name || agent.business_name || 'Agent') : 'Unknown'
  const agentColor = agent?.brand_color || '#7C6FFF'
  const masked = maskPhone(customer.mobile)
  const lastSeen = fmtRelative(customer.last_seen_at)
  const tryons = customer.recent_tryons || []
  const count = customer.tryon_count || tryons.length || 0

  return (
    <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'var(--r-lg)',overflow:'hidden',boxShadow:'var(--sh-sm)',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{display:'flex',alignItems:'center',gap:12,padding:'14px 16px'}}>
        <div style={{width:38,height:38,borderRadius:'50%',background:`linear-gradient(135deg,${agentColor},${agentColor}99)`,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:14,color:'#fff',flexShrink:0,fontFamily:'var(--mono)'}}>
          {phoneInitial(customer.mobile)}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:'13.5px',fontWeight:700,fontFamily:'var(--mono)',letterSpacing:'.02em',color:'var(--text)',marginBottom:4}}>{masked}</div>
          <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
            <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'2px 8px',borderRadius:20,fontSize:11,fontWeight:600,background:agentColor+'18',color:agentColor,border:`1px solid ${agentColor}30`}}>
              🤖 {agentName}
            </span>
            {customer.has_base_image && <span style={{fontSize:13}}>📸</span>}
          </div>
        </div>
      </div>
      {/* Try-on strip */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:3,padding:'10px 12px',background:'var(--surface-2)'}}>
        {[0,1,2,3].map(i => {
          const t = tryons[i]
          const url = t?.result_url || t?.image_url || ''
          const day = t ? fmtDay(t.created_at) : ''
          const showMore = i===3 && count>4
          return (
            <div key={i} style={{aspectRatio:'3/4',borderRadius:7,overflow:'hidden',background:'var(--surface-3)',cursor:url?'pointer':'default',position:'relative'}}
              onClick={()=>url&&onLightbox(url,`${masked} · ${day}`)}>
              {url ? <img src={url} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} loading="lazy"/>
                : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,opacity:.4}}>👗</div>}
              {showMore && <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,.55)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,fontWeight:700,color:'#fff'}}>+{count-3}</div>}
            </div>
          )
        })}
      </div>
      {/* Footer */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',borderTop:'1px solid var(--border)'}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{fontSize:'11.5px',color:'var(--text-3)'}}>👗&nbsp;<strong style={{color:'var(--text)',fontWeight:700}}>{count}</strong>&nbsp;try-ons</span>
          <span style={{fontSize:'11.5px',color:'var(--text-3)'}}>🕐&nbsp;{lastSeen}</span>
        </div>
        <button onClick={()=>onAlbum(customer.agent_id, customer.mobile, masked)} style={{background:'var(--surface-2)',border:'1px solid var(--border-md)',borderRadius:8,padding:'5px 10px',fontSize:12,fontWeight:600,color:'var(--text-2)',cursor:'pointer',transition:'var(--t)',fontFamily:'var(--font)'}}>
          Album →
        </button>
      </div>
    </div>
  )
}

export default function Conversations() {
  const toast = useToast()
  const [agents, setAgents] = useState([])
  const [agentsMap, setAgentsMap] = useState({})
  const [customers, setCustomers] = useState([])
  const [stats, setStats] = useState({customers:0,tryons:0,agents:0})
  const [loading, setLoading] = useState(true)
  const [activeAgent, setActiveAgent] = useState('')
  const [sort, setSort] = useState('recent')
  const [phoneSearch, setPhoneSearch] = useState('')
  const [skip, setSkip] = useState(0)
  const [total, setTotal] = useState(0)
  const [lightbox, setLightbox] = useState(null)
  const [album, setAlbum] = useState(null)    // null | 'loading' | { masked, tryons[] }

  // Inject albumSpin keyframe once
  useEffect(() => {
    if (document.getElementById('album-spin-style')) return
    const s = document.createElement('style')
    s.id = 'album-spin-style'
    s.textContent = '@keyframes albumSpin{to{transform:rotate(360deg)}}'
    document.head.appendChild(s)
  }, [])
  const [tabCounts, setTabCounts] = useState({})
  const searchTimer = useRef(null)

  const load = useCallback(async (reset=false) => {
    setLoading(true)
    const currentSkip = reset ? 0 : skip
    if (reset) setSkip(0)
    try {
      let qs = `limit=${LIMIT}&skip=${currentSkip}`
      if (activeAgent) qs += `&agent_id=${activeAgent}`
      const data = await apiFetch('/owner/customers?'+qs)
      let list = data.customers || []
      const tot = data.total || list.length
      const totalTryons = data.total_tryons || list.reduce((s,c)=>s+(c.tryon_count||0),0)
      
      // Client-side phone search
      const q = phoneSearch.replace(/\D/g,'')
      if (q) list = list.filter(c=>String(c.mobile||'').includes(q))
      
      // Client-side sort
      if (sort==='most_tryons') list = [...list].sort((a,b)=>(b.tryon_count||0)-(a.tryon_count||0))
      
      setCustomers(list)
      setTotal(tot)
      setStats(s=>({...s, customers:tot, tryons:totalTryons}))
    } catch(e) { toast(e.message,'error') } finally { setLoading(false) }
  }, [activeAgent, sort, phoneSearch, skip])

  useEffect(() => {
    apiFetch('/agents').then(d => {
      const list = d.agents || []
      const map = {}
      list.forEach(a=>{ map[a._id]=a })
      setAgents(list); setAgentsMap(map)
      setStats(s=>({...s, agents:list.filter(a=>a.published).length}))
    }).catch(()=>{})
  }, [])

  useEffect(() => { load(true) }, [activeAgent, sort])
  
  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => load(true), 350)
  }, [phoneSearch])

  const exportCSV = async () => {
    try {
      toast('Preparing CSV…','info',2000)
      // Fetch all customers (paginate up to 5000)
      let allRows = [], skip = 0
      while (true) {
        const qs = `limit=100&skip=${skip}${activeAgent?'&agent_id='+activeAgent:''}`
        const data = await apiFetch(`/owner/customers?${qs}`)
        const batch = data.customers || []
        allRows.push(...batch)
        if (batch.length < 100 || allRows.length >= 5000) break
        skip += 100
      }
      if (!allRows.length) return toast('No customers to export','info')

      // Build CSV with real (unmasked) phone numbers for admin use
      const csvEsc = val => {
        const s = String(val??'')
        if (s.includes(',') || s.includes('"') || s.includes('\n'))
          return '"' + s.replace(/"/g,'""') + '"'
        return s
      }
      const fmtDT = iso => iso ? new Date(iso).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : ''
      const header = ['Mobile','Agent Name','Business Name','Try-On Count','Last Active','Joined Date','Has Base Photo','Category']
      const lines = allRows.map(r => {
        const agent = r.agent || agentsMap[r.agent_id] || null
        return [
          rawPhone(r.mobile),                                          // full unmasked number
          agent?.agent_name || agent?.business_name || '',
          agent?.business_name || '',
          r.tryon_count || 0,
          fmtDT(r.last_seen_at),
          fmtDT(r.created_at),
          r.has_base_image ? 'Yes' : 'No',
          agent?.category || '',
        ].map(csvEsc).join(',')
      })
      const csv = [header.join(','), ...lines].join('\r\n')
      // BOM for Excel UTF-8 compatibility
      const blob = new Blob(['\uFEFF' + csv], {type:'text/csv;charset=utf-8;'})
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const agentSlug = activeAgent && agentsMap[activeAgent]
        ? (agentsMap[activeAgent].slug || agentsMap[activeAgent].agent_name || 'agent').replace(/\s+/g,'-').toLowerCase()
        : 'all'
      a.href = url
      a.download = `boutique-customers-${agentSlug}-${new Date().toISOString().slice(0,10)}.csv`
      document.body.appendChild(a); a.click()
      setTimeout(()=>{ URL.revokeObjectURL(url); a.remove() }, 1000)
      toast(`✅ Exported ${allRows.length} customer${allRows.length===1?'':'s'} to CSV`,'success',4000)
    } catch(e) { toast(e.message,'error') }
  }

  const openAlbum = async (agentId, mobile, masked) => {
    setAlbum('loading')
    try {
      // Strategy: /public/album returns stale stored S3 URLs (images appear black/broken).
      // /agents/:id/tryons generates FRESH presigned URLs on each call — same approach
      // that makes images work in the Agents page TryonSheet.
      // So: fetch fresh URLs from /agents/:id/tryons, filter by mobile.
      const data = await apiFetch(`/agents/${agentId}/tryons?limit=100`)
      // Response shape: { customers: [{ mobile, tryons: [{result_url,...}] }] }
      const customers = data.customers || []
      // Normalise mobile for comparison — strip non-digits, compare last 10 digits
      const norm = m => String(m||'').replace(/\D/g,'').slice(-10)
      const mobileLast10 = norm(mobile)
      // Find matching customer(s) — a customer may appear once per agent
      const matched = customers.filter(cu => norm(cu.mobile) === mobileLast10)
      const tryons = matched.flatMap(cu => cu.tryons || [])

      if (!tryons.length) {
        // Fallback: try /public/album in case agent_id mismatch
        const sessionId = localStorage.getItem('ba_session') || ''
        const pub = await apiFetch(
          `/public/album?agent_id=${agentId}&mobile=${encodeURIComponent(mobile)}`,
          { headers: { 'Content-Type': 'application/json', 'x-session-id': sessionId } }
        )
        const pubTryons = pub.tryons || []
        if (!pubTryons.length) {
          setAlbum(null)
          toast('No try-ons found for this customer', 'info')
          return
        }
        setAlbum({ masked, tryons: pubTryons })
        return
      }
      setAlbum({ masked, tryons })
    } catch(err) {
      setAlbum(null)
      toast('Could not load album: ' + err.message, 'error')
    }
  }

  const totalPages = Math.ceil(total / LIMIT)
  const page = Math.floor(skip / LIMIT) + 1

  return (
    <Layout title="Conversations" topbarLeft="Conversations" topbarRight={
      <button onClick={exportCSV} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'7px 14px',borderRadius:9,border:'1px solid var(--border)',background:'var(--surface-2)',fontSize:'12.5px',fontWeight:600,color:'var(--text)',cursor:'pointer',fontFamily:'var(--font)'}}>
        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Export CSV
      </button>
    }>
      <div className="content" style={{maxWidth:1200}}>
        <style>{`.customers-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}@media(max-width:900px){.customers-grid{grid-template-columns:1fr 1fr}}@media(max-width:600px){.customers-grid{grid-template-columns:1fr}}.agent-tab{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:20px;border:1.5px solid var(--border-md);background:var(--surface-2);font-size:12px;font-weight:600;cursor:pointer;transition:var(--t);white-space:nowrap;font-family:var(--font)}.agent-tab:hover{border-color:var(--accent);background:var(--accent-dim)}.agent-tab.active{border-color:var(--accent);background:var(--accent-dim);color:var(--accent)}.agent-tab .tab-count{font-size:10px;padding:1px 5px;border-radius:10px;background:rgba(0,0,0,.08);font-weight:700}.agent-tab.active .tab-count{background:var(--accent);color:#fff}
          .conv-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:22px}
          .conv-stat-card{position:relative;background:var(--surface);border:1px solid var(--border);border-radius:var(--r-lg);padding:16px 20px;display:flex;align-items:center;gap:14px;box-shadow:var(--sh-sm)}
          .conv-stat-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0}
          .conv-stat-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--text-3);margin-bottom:6px}
          .conv-stat-num{font-family:var(--mono);font-size:28px;font-weight:800;letter-spacing:-.04em;line-height:1}
          .conv-filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:20px;flex-wrap:wrap}
          .conv-filter-search{display:flex;align-items:center;gap:8px;background:var(--surface);border:1.5px solid var(--border);border-radius:11px;padding:0 14px;height:38px;flex:1;max-width:360px}
          @media(max-width:600px){
            .conv-stats{gap:8px}
            .conv-stat-card{flex-direction:column;align-items:center;text-align:center;padding:14px 8px;gap:8px}
            .conv-stat-icon{width:36px;height:36px;border-radius:10px;font-size:18px}
            .conv-stat-label{font-size:9px;margin-bottom:2px;letter-spacing:.04em;line-height:1.3;min-height:24px;display:flex;align-items:center;justify-content:center}
            .conv-stat-num{font-size:21px}
            .conv-filter-bar{gap:8px}
            .conv-filter-search{max-width:none;flex:1 1 100%}
          }`}</style>

        {/* Stats */}
        <div className="conv-stats">
          {[
            ['👤','Total Customers',stats.customers,'rgba(124,111,255,.13)'],
            ['👗','Try-Ons Generated',stats.tryons,'rgba(20,184,166,.13)'],
            ['🤖','Published Agents',stats.agents,'rgba(236,72,153,.13)'],
          ].map(([icon,lbl,val,iconBg])=>(
            <div key={lbl} className="conv-stat-card">
              <div className="conv-stat-icon" style={{background:iconBg}}>{icon}</div>
              <div style={{flex:1,minWidth:0}}>
                <div className="conv-stat-label">{lbl}</div>
                <div className="conv-stat-num">{loading?'—':fmtNum(val)}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Agent filter tabs */}
        <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap',marginBottom:16}}>
          <button className={`agent-tab${activeAgent===''?' active':''}`} onClick={()=>setActiveAgent('')}>
            All Agents <span className="tab-count">{total||'—'}</span>
          </button>
          {agents.filter(a=>a.published).map(a=>(
            <button key={a._id} className={`agent-tab${activeAgent===a._id?' active':''}`}
              onClick={()=>setActiveAgent(a._id)}
              style={{'--tab-color':a.brand_color||'#7C6FFF'}}>
              <span style={{width:8,height:8,borderRadius:'50%',background:a.brand_color||'#7C6FFF',flexShrink:0,display:'block'}}/>
              {a.agent_name||a.business_name||'Agent'}
              <span className="tab-count">—</span>
            </button>
          ))}
        </div>

        {/* Filter bar */}
        <div className="conv-filter-bar">
          <div className="conv-filter-search">
            <span style={{fontSize:14}}>🔍</span>
            <input value={phoneSearch} onChange={e=>setPhoneSearch(e.target.value)} placeholder="Search by phone number…" style={{flex:1,background:'none',border:'none',outline:'none',fontSize:13,color:'var(--text)',fontFamily:'var(--font)'}}/>
          </div>
          <select value={sort} onChange={e=>setSort(e.target.value)} style={{height:38,padding:'0 28px 0 12px',borderRadius:11,border:'1.5px solid var(--border)',background:'var(--surface)',fontSize:'12.5px',fontWeight:600,color:'var(--text-2)',cursor:'pointer',outline:'none',fontFamily:'var(--font)',appearance:'none',backgroundImage:`url("data:image/svg+xml,%3Csvg width='10' height='6' fill='none' stroke='%239EA3BB' stroke-width='2' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E")`,backgroundRepeat:'no-repeat',backgroundPosition:'right 10px center'}}>
            <option value="recent">Most Recent</option>
            <option value="most_tryons">Most Try-Ons</option>
          </select>
          <button onClick={()=>load(true)} style={{height:38,padding:'0 14px',borderRadius:11,border:'1.5px solid var(--border)',background:'var(--surface)',fontSize:'12.5px',fontWeight:600,color:'var(--text-2)',cursor:'pointer',display:'flex',alignItems:'center',gap:6,fontFamily:'var(--font)'}}>↻ Refresh</button>
          <button onClick={exportCSV} style={{height:38,padding:'0 14px',borderRadius:11,border:'1.5px solid var(--border)',background:'var(--surface)',fontSize:'12.5px',fontWeight:600,color:'var(--text)',cursor:'pointer',display:'flex',alignItems:'center',gap:6,fontFamily:'var(--font)'}}>
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Export CSV
          </button>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="customers-grid">{[0,1,2,3,4,5].map(i=><div key={i} className="skel" style={{height:240,borderRadius:'var(--r-lg)',opacity:1-i*.1}}/>)}</div>
        ) : customers.length===0 ? (
          <div style={{display:'grid'}}>
            <div style={{textAlign:'center',padding:'64px 20px',color:'var(--text-3)'}}>
              <div style={{fontSize:42,marginBottom:12,opacity:.5}}>👤</div>
              <div style={{fontSize:'14.5px',fontWeight:700,color:'var(--text-2)',marginBottom:6}}>No customers yet</div>
              <div style={{fontSize:13,lineHeight:1.6}}>When customers interact with your published agents, they'll appear here.</div>
            </div>
          </div>
        ) : (
          <div className="customers-grid">
            {customers.map((c,i)=><CustomerCard key={c._id||i} customer={c} agentsMap={agentsMap} onAlbum={openAlbum} onLightbox={(url,cap)=>setLightbox({url,cap})}/>)}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',paddingTop:18,flexWrap:'wrap',gap:10}}>
            <span style={{fontSize:'12.5px',color:'var(--text-3)'}}>Showing {skip+1}–{Math.min(skip+customers.length,total)} of {total} customers</span>
            <div style={{display:'flex',gap:6}}>
              <button className="btn btn-secondary btn-sm" disabled={page<=1} onClick={()=>{setSkip(s=>Math.max(0,s-LIMIT));load(false)}}>← Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={(skip+LIMIT)>=total} onClick={()=>{setSkip(s=>s+LIMIT);load(false)}}>Next →</button>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.9)',backdropFilter:'blur(12px)',zIndex:999,display:'flex',alignItems:'center',justifyContent:'center',padding:20}} onClick={()=>setLightbox(null)}>
          <button style={{position:'absolute',top:20,right:20,background:'rgba(255,255,255,.1)',border:'none',color:'#fff',width:36,height:36,borderRadius:9,cursor:'pointer',fontSize:18,display:'flex',alignItems:'center',justifyContent:'center'}} onClick={()=>setLightbox(null)}>✕</button>
          <img src={lightbox.url} alt={lightbox.cap} style={{maxWidth:'100%',maxHeight:'90vh',borderRadius:'var(--r-lg)',boxShadow:'0 24px 80px rgba(0,0,0,.6)'}} onClick={e=>e.stopPropagation()}/>
          {lightbox.cap && <div style={{position:'absolute',bottom:24,left:'50%',transform:'translateX(-50%)',background:'rgba(0,0,0,.7)',color:'#fff',fontSize:12,padding:'7px 16px',borderRadius:20,fontFamily:'var(--mono)',whiteSpace:'nowrap'}}>{lightbox.cap}</div>}
        </div>
      )}

      {/* ── Album Modal ── */}
      {album && (
        <div onClick={e=>e.target===e.currentTarget&&setAlbum(null)}
          style={{position:'fixed',inset:0,background:'rgba(0,0,0,.85)',backdropFilter:'blur(12px)',zIndex:998,overflowY:'auto',padding:'24px 20px'}}>
          {album==='loading' ? (
            <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100%',minHeight:200}}>
              <div style={{width:36,height:36,border:'3px solid rgba(255,255,255,.2)',borderTopColor:'#fff',borderRadius:'50%',animation:'albumSpin .7s linear infinite'}}/>
            </div>
          ) : (
            <div style={{maxWidth:860,margin:'0 auto',width:'100%'}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:20}}>
                <div>
                  <div style={{fontSize:17,fontWeight:800,color:'#fff',letterSpacing:'-.02em'}}>{album.masked}</div>
                  <div style={{fontSize:12,color:'rgba(255,255,255,.45)',marginTop:2}}>{album.tryons.length} try-on{album.tryons.length!==1?'s':''}</div>
                </div>
                <button onClick={()=>setAlbum(null)} style={{background:'rgba(255,255,255,.1)',border:'none',color:'#fff',width:36,height:36,borderRadius:'50%',fontSize:18,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:10}}>
                {album.tryons.map((t,i)=>(
                  <div key={i} onClick={()=>setLightbox({url:t.result_url||t.image_url||'', cap:new Date(t.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})})}
                    style={{borderRadius:10,overflow:'hidden',aspectRatio:'3/4',background:'#111',cursor:'pointer'}}>
                    {(t.result_url||t.image_url)&&<img src={t.result_url||t.image_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} loading="lazy"/>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Layout>
  )
}