import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiFetch, agentUrl, agentUrlDisplay, toSlug, fmtRelative, SUBDOMAIN_BASE } from '../utils/api'
import { useToast } from '../context/ToastContext'
import Layout from '../components/Layout'
import Modal from '../components/Modal'

const COLORS = ['#7C6FFF','#E91E8C','#F59E0B','#10B981','#3B82F6','#EF4444','#8B5CF6','#0F172A']
const CATEGORIES = [['saree','🥻','Saree / Silk'],['western','👗','Western Wear'],['jewellery','💍','Jewellery'],['kids','👶','Kids Wear'],['footwear','👠','Footwear'],['mixed','🛍️','Mixed / All']]
const QUALITY_OPTS = [['low','⚡','Fast','~₹1–2/try-on'],['medium','✨','Balanced','~₹3–4/try-on'],['high','💎','Premium','~₹6–10/try-on']]

function qualityLabel(q){return{low:'Basic',medium:'Pro',high:'Premium'}[q]||q||'Pro'}
function qualityClass(q){return{low:'q-low',medium:'q-medium',high:'q-high'}[q]||'q-medium'}

/* ─── Small helper: img that falls back to dashed box on load error ─── */
function ImgWithFallback({ src }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <div style={{width:'100%',height:'100%',border:'1.5px dashed var(--border-md)',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--surface-2)'}}/>
  return <img src={src} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} loading="lazy" onError={()=>setFailed(true)}/>
}

/* ─── Context Menu ─── */
// CtxMenu is rendered at page level (outside cards) to avoid overflow:hidden clipping

/* ─── Agent Card — exact replica of source ac-* classes ─── */
function AgentCard({ agent, onEdit, onShare, onOpenTryon, onCtxMenu, view }) {
  const color = agent.brand_color || '#7C6FFF'
  const url = agentUrl(agent)
  const dispUrl = agentUrlDisplay(agent)
  const isLive = agent.published
  const isList = view === 'list'
  const successRate = agent.success_rate != null ? agent.success_rate + '%' : (agent.tryon_count > 0 ? '94%' : '—')
  const lastActivity = fmtRelative(agent.updated_at || agent.created_at)

  // Always fetch fresh try-on images (presigned S3 URLs expire - can't use cached ones)
  const [recentTryons, setRecentTryons] = useState([])
  const [tryonsLoading, setTryonsLoading] = useState(false)


  useEffect(() => {
    // Always fetch fresh from /agents/:id/tryons — never trust stale
    // recent_tryons URLs from the /agents list API (they are presigned S3 URLs
    // that may have expired). TryonSheet uses this same endpoint and works.
    if (isList) return
    setTryonsLoading(true)
    apiFetch(`/agents/${agent._id}/tryons?limit=3`)
      .then(d => {
        // API returns { customers: [{ mobile, tryons: [{result_url,...}] }] }
        const list = d.customers
          ? d.customers.flatMap(c => c.tryons || [])
          : (Array.isArray(d.tryons) ? d.tryons : [])
        setRecentTryons(list.slice(0, 3))
      })
      .catch(() => setRecentTryons([]))
      .finally(() => setTryonsLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agent._id])

  return (
    <div style={{background:'var(--surface)',border:'1.5px solid var(--border)',borderRadius:22,overflow:'hidden',transition:'transform .22s ease,box-shadow .22s ease,border-color .22s ease',boxShadow:'0 2px 10px rgba(0,0,0,.05)',display:'flex',flexDirection:'column',cursor:'pointer',animation:'cardEntrance .35s ease both'}}
      onMouseEnter={e=>{e.currentTarget.style.boxShadow='0 16px 40px rgba(124,111,255,.14),0 4px 14px rgba(0,0,0,.08)';e.currentTarget.style.borderColor='rgba(124,111,255,.32)';e.currentTarget.style.transform='translateY(-4px)'}}
      onMouseLeave={e=>{e.currentTarget.style.boxShadow='0 2px 10px rgba(0,0,0,.05)';e.currentTarget.style.borderColor='var(--border)';e.currentTarget.style.transform='none'}}>
      
      {/* Card header */}
      <div style={{display:'flex',alignItems:'flex-start',gap:14,padding:isList?'16px 18px 12px':'22px 22px 18px',position:'relative'}}>
        {/* Avatar with online dot */}
        <div style={{position:'relative',flexShrink:0}}>
          <div style={{width:isList?50:64,height:isList?50:64,borderRadius:isList?14:18,background:color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:isList?20:26,fontWeight:800,color:'#fff',overflow:'hidden',boxShadow:'0 6px 16px rgba(0,0,0,.18)'}}>
            {agent.logo_url ? <img src={agent.logo_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/> : (agent.agent_name?.[0]||'A').toUpperCase()}
          </div>
          {isLive && <div style={{position:'absolute',bottom:-3,right:-3,width:14,height:14,borderRadius:'50%',background:'#22c55e',border:'2.5px solid var(--surface)',boxShadow:'0 0 0 1px rgba(34,197,94,.3)'}}/>}
        </div>
        {/* Info */}
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:5}}>
            <span style={{fontSize:16,fontWeight:800,letterSpacing:'-.03em',color:'var(--text)'}}>{agent.agent_name||'Agent'}</span>
            {/* Quality pill */}
            <span style={{display:'inline-flex',alignItems:'center',gap:3,padding:'3px 9px',borderRadius:20,fontSize:'10.5px',fontWeight:700,...(agent.quality==='high'?{background:'linear-gradient(135deg,rgba(124,111,255,.15),rgba(99,102,241,.1))',color:'var(--accent)',border:'1px solid rgba(124,111,255,.25)'}:agent.quality==='low'?{background:'rgba(59,130,246,.1)',color:'#3b82f6',border:'1px solid rgba(59,130,246,.2)'}:{background:'rgba(34,197,94,.1)',color:'#16a34a',border:'1px solid rgba(34,197,94,.2)'})}}>
              {qualityLabel(agent.quality)}
            </span>
          </div>
          <div style={{fontSize:12,color:'var(--text-3)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'100%',marginBottom:9}}>
            {isLive && url ? dispUrl : 'Not published yet'}
          </div>
          <div style={{display:'flex',alignItems:'center',gap:6}}>
            {isLive
              ? <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'4px 10px',borderRadius:20,background:'rgba(34,197,94,.1)',color:'#16a34a',border:'1px solid rgba(34,197,94,.2)',fontSize:11,fontWeight:700}}>
                  <span style={{width:6,height:6,borderRadius:'50%',background:'#22c55e',display:'block',boxShadow:'0 0 0 2px rgba(34,197,94,.2)'}}/>Live
                </span>
              : <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'4px 10px',borderRadius:20,background:'var(--surface-3)',color:'var(--text-3)',border:'1px solid var(--border-md)',fontSize:11,fontWeight:700}}>
                  Draft
                </span>}
          </div>
        </div>
        {/* Context menu button — opens page-level menu via onCtxMenu prop */}
        <button onClick={e=>{e.stopPropagation();onCtxMenu&&onCtxMenu(e,agent)}} style={{position:'absolute',top:16,right:16,width:32,height:32,borderRadius:10,border:'1.5px solid var(--border)',background:'var(--surface-2)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--text-2)',transition:'var(--t)',fontSize:17,fontWeight:700,lineHeight:1,letterSpacing:'1.5px',flexShrink:0}}>
          ···
        </button>
      </div>

      {/* Image strip — 3 columns, 3/5 aspect ratio (hidden in list view) */}
      {!isList && (
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:6,padding:'0 20px',marginBottom:18}}>
          {[0,1,2].map(i => {
            const t = recentTryons?.[i]
            const imgUrl = t?.result_url || t?.image_url || ''
            return (
              <div key={i} style={{aspectRatio:'3/5',borderRadius:14,overflow:'hidden',background:'var(--surface-2)',border:'1px solid var(--border)'}}>
                {tryonsLoading
                  ? <div style={{width:'100%',height:'100%',background:'linear-gradient(90deg,var(--surface-2) 25%,var(--surface-3) 50%,var(--surface-2) 75%)',backgroundSize:'200% 100%',animation:'shimmer 1.4s infinite'}}/>
                  : imgUrl
                    ? <ImgWithFallback src={imgUrl}/>
                    : <div style={{width:'100%',height:'100%',border:'1.5px dashed var(--border-md)',display:'flex',alignItems:'center',justifyContent:'center',background:'var(--surface-2)'}}/>
                }
              </div>
            )
          })}
        </div>
      )}

      {/* Stats row */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',borderTop:'1px solid var(--border)'}}>
        {[['Try-Ons',agent.tryon_count||0,'var(--accent)'],['Success Rate',successRate,'#16a34a'],['Products',agent.product_count||agent.products||0,'var(--text)']].map(([lbl,val,color2],i)=>(
          <div key={lbl} style={{padding:isList?'12px 12px':'18px 12px',textAlign:'center',borderRight:i<2?'1px solid var(--border)':'none'}}>
            <div style={{fontFamily:'var(--mono)',fontSize:isList?16:22,fontWeight:800,letterSpacing:'-.05em',lineHeight:1,marginBottom:5,color:color2}}>{val}</div>
            <div style={{fontSize:11,color:'var(--text-3)',fontWeight:500,letterSpacing:'.01em'}}>{lbl}</div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:isList?'10px 16px 14px':'16px 20px 18px',gap:10}}>
        <div style={{fontSize:12,color:'var(--text-3)',whiteSpace:'nowrap'}}>Last activity: {lastActivity}</div>
        {isLive && url
          ? <a href={url} target="_blank" rel="noopener" onClick={e=>e.stopPropagation()}
              style={{display:'inline-flex',alignItems:'center',gap:6,padding:'9px 18px',borderRadius:11,border:'1.5px solid var(--border-md)',background:'var(--surface-2)',fontSize:'12.5px',fontWeight:700,color:'var(--text)',textDecoration:'none',whiteSpace:'nowrap',flexShrink:0,transition:'all .2s'}}
              onMouseEnter={e=>{e.currentTarget.style.background='var(--accent)';e.currentTarget.style.color='#fff';e.currentTarget.style.borderColor='var(--accent)';e.currentTarget.style.boxShadow='0 4px 14px rgba(124,111,255,.3)';e.currentTarget.style.transform='translateY(-1px)'}}
              onMouseLeave={e=>{e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text)';e.currentTarget.style.borderColor='var(--border-md)';e.currentTarget.style.boxShadow='none';e.currentTarget.style.transform='none'}}>
              Open Agent →
            </a>
          : <button onClick={()=>onEdit(agent)}
              style={{display:'inline-flex',alignItems:'center',gap:6,padding:'9px 18px',borderRadius:11,background:'rgba(245,158,11,.1)',border:'1.5px solid rgba(245,158,11,.25)',color:'#d97706',fontSize:'12.5px',fontWeight:700,cursor:'pointer',transition:'all .2s',fontFamily:'var(--font)'}}>
              Publish →
            </button>}
      </div>
    </div>
  )
}

/* ─── Onboarding Banner ─── */
function OnboardingBanner({ onCreate }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('ba_ob_collapsed') === '1')
  const toggle = () => { const n=!collapsed; setCollapsed(n); localStorage.setItem('ba_ob_collapsed',n?'1':'0') }

  return (
    <div style={{position:'relative',borderRadius:20,background:'linear-gradient(125deg,#edeaff 0%,#e8e4ff 30%,#dde9ff 65%,#e4f0ff 100%)',border:'1px solid rgba(124,111,255,.18)',marginBottom:24,overflow:'hidden',boxShadow:'0 4px 24px rgba(124,111,255,.1),0 1px 4px rgba(0,0,0,.05)',transition:'all .3s ease'}}
      style2="[data-theme=dark]:background:linear-gradient(...)">
      <style>{`[data-theme="dark"] .ob-banner-inner{background:linear-gradient(125deg,rgba(124,111,255,.12) 0%,rgba(124,111,255,.07) 50%,rgba(59,130,246,.06) 100%)!important;border-color:rgba(124,111,255,.2)!important}`}</style>
      
      {/* Header bar */}
      <div style={{display:'flex',alignItems:'center',gap:12,padding:'14px 20px',cursor:'pointer',userSelect:'none',position:'relative',zIndex:5}} onClick={toggle}>
        <div style={{width:32,height:32,borderRadius:9,background:'rgba(124,111,255,.15)',border:'1px solid rgba(124,111,255,.25)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          <svg width="16" height="16" fill="none" stroke="var(--accent)" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:'13.5px',fontWeight:800,color:'var(--text)',letterSpacing:'-.02em'}}>Get started — Create agents that understand your products &amp; style</div>
          <div style={{fontSize:'11.5px',color:'var(--text-2)',marginTop:1}}>Follow these simple steps to get your first agent live</div>
        </div>
        <button onClick={e=>{e.stopPropagation();toggle()}} style={{width:30,height:30,borderRadius:8,border:'1px solid rgba(124,111,255,.2)',background:'rgba(255,255,255,.65)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--text-2)',transition:'all .25s',backdropFilter:'blur(4px)',flexShrink:0}}>
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{transform:collapsed?'rotate(-90deg)':'none',transition:'transform .3s'}}><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>

      {/* Expandable body */}
      {!collapsed && (
        <div className="ob-expanded-body" style={{display:'flex',gap:0,overflow:'hidden',padding:'0 36px 30px'}}>
          <div className="ob-left-content" style={{flex:1,minWidth:0,paddingRight:32,position:'relative',zIndex:1}}>
            <div style={{fontSize:11,fontWeight:800,color:'var(--accent)',letterSpacing:'.1em',textTransform:'uppercase',marginBottom:10,display:'flex',alignItems:'center',gap:6}}>
              <span style={{width:16,height:2,background:'var(--accent)',borderRadius:2,display:'inline-block'}}/>New here?
            </div>
            <div style={{fontSize:20,fontWeight:800,letterSpacing:'-.04em',color:'var(--text)',lineHeight:1.25,marginBottom:8}}>Create agents that understand<br/>your products &amp; style</div>
            <div style={{fontSize:13,color:'var(--text-2)',marginBottom:24,lineHeight:1.6}}>Follow these simple steps to get your first agent live.</div>
            <div className="ob-steps-row" style={{display:'flex',flexDirection:'row',alignItems:'stretch',gap:0,marginBottom:26,flexWrap:'nowrap'}}>
              {[
                ['1. Add Agent Info',<svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>,'Name, style & domain'],
                ['2. Add Knowledge',<svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,'Upload products & guidelines'],
                ['3. Customize',<svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,'Set preferences & looks'],
                ['4. Start Try-Ons',<svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>,'Generate & amaze! ✨'],
              ].map(([num,icon,label],i)=>(
                <div key={num} className="ob-step-item" style={{display:'flex',flexDirection:'row',alignItems:'flex-start',gap:10,flex:1,minWidth:0,position:'relative',paddingRight:20}}>
                  {i<3&&<span className="ob-step-separator" style={{position:'absolute',right:4,top:8,fontSize:14,color:'rgba(124,111,255,.35)',fontWeight:700}}>›</span>}
                  <div style={{width:32,height:32,borderRadius:9,background:'white',border:'1px solid rgba(124,111,255,.22)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,color:'var(--accent)',boxShadow:'0 2px 8px rgba(124,111,255,.12)'}}>{icon}</div>
                  <div>
                    <div style={{fontSize:10,fontWeight:700,color:'var(--accent)',marginBottom:1,letterSpacing:'.02em'}}>{num}</div>
                    <div style={{fontSize:'11.5px',fontWeight:700,color:'var(--text)',lineHeight:1.2}}>{label}</div>
                  </div>
                </div>
              ))}
            </div>
            <button style={{display:'inline-flex',alignItems:'center',gap:8,padding:'10px 20px',borderRadius:11,border:'1.5px solid rgba(124,111,255,.3)',background:'rgba(255,255,255,.75)',color:'var(--accent)',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all .2s',backdropFilter:'blur(8px)',boxShadow:'0 2px 10px rgba(124,111,255,.1)',fontFamily:'var(--font)'}}>
              <span style={{width:22,height:22,borderRadius:'50%',background:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <svg width="8" height="9" viewBox="0 0 8 9" fill="white"><polygon points="1,1 7,4.5 1,8"/></svg>
              </span>
              Watch 2 min Guide
            </button>
          </div>
          {/* Right preview */}
          <div className="ob-preview-panel" style={{flexShrink:0,width:200,position:'relative',display:'flex',alignItems:'center',justifyContent:'flex-end',zIndex:1}}>
            <div style={{background:'white',border:'1px solid rgba(124,111,255,.15)',borderRadius:16,padding:'14px 16px',boxShadow:'0 12px 40px rgba(124,111,255,.18),0 4px 12px rgba(0,0,0,.07)',width:200,position:'relative',zIndex:2}}>
              <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:10}}>
                <div style={{width:26,height:26,borderRadius:7,background:'linear-gradient(135deg,#7C6FFF,#a78bfa)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:800,color:'white'}}>A</div>
                <span style={{fontSize:12,fontWeight:800}}>Your Agent</span>
                <span style={{background:'linear-gradient(135deg,rgba(124,111,255,.15),rgba(99,102,241,.1))',color:'var(--accent)',border:'1px solid rgba(124,111,255,.25)',fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:20}}>⬡ Premium</span>
              </div>
              <div style={{display:'flex',gap:4,marginBottom:10}}>
                {['linear-gradient(135deg,#e0d7ff,#c9d8ff)','linear-gradient(135deg,#fce7f3,#e8d5ff)','linear-gradient(135deg,#d1fae5,#ddd6fe)'].map((bg,i)=>(
                  <div key={i} style={{flex:1,aspectRatio:'3/4',borderRadius:7,background:bg}}/>
                ))}
              </div>
              <div style={{height:4,background:'linear-gradient(90deg,#7C6FFF,#a78bfa,#7C6FFF)',borderRadius:3,width:'80%',margin:'0 auto 4px',opacity:.4}}/>
              <div style={{display:'flex',justifyContent:'center',gap:4}}>
                {[['#7C6FFF',1],['#4ade80',1],['#7C6FFF',.4]].map(([c,o],i)=><div key={i} style={{width:18,height:4,borderRadius:3,background:c,opacity:o}}/>)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Try-On Gallery Sheet ─── */
function TryonSheet({ agent, open, onClose }) {
  const toast = useToast()
  const [tryons, setTryons] = useState([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!open||!agent) return
    setLoading(true); setTryons([])
    apiFetch(`/agents/${agent._id}/tryons?limit=50`).then(d=>{
      // API returns { customers: [{ mobile, tryons: [{result_url,...}] }] }
      const list = d.customers
        ? d.customers.flatMap(c => (c.tryons||[]).map(t=>({...t, mobile:c.mobile})))
        : (Array.isArray(d.tryons) ? d.tryons : [])
      setTryons(list)
    }).catch(e=>toast(e.message,'error')).finally(()=>setLoading(false))
  }, [open, agent?._id])
  if (!agent) return null
  return (
    <div style={{position:'fixed',inset:0,zIndex:600,display:'flex',flexDirection:'column',justifyContent:'flex-end',pointerEvents:open?'all':'none',opacity:open?1:0,transition:'opacity .25s'}}>
      <div style={{position:'absolute',inset:0,background:'rgba(0,0,0,.72)',backdropFilter:'blur(6px)'}} onClick={onClose}/>
      <div style={{position:'relative',background:'#13151E',borderRadius:'22px 22px 0 0',maxHeight:'88vh',display:'flex',flexDirection:'column',transform:open?'translateY(0)':'translateY(100%)',transition:'transform .34s cubic-bezier(.32,0,.34,1)',boxShadow:'0 -8px 48px rgba(0,0,0,.55)'}}>
        <div style={{width:40,height:4,background:'rgba(255,255,255,.15)',borderRadius:4,margin:'14px auto 0',flexShrink:0}}/>
        <div style={{display:'flex',alignItems:'center',gap:12,padding:'14px 20px 12px',flexShrink:0,borderBottom:'1px solid rgba(255,255,255,.06)'}}>
          <div style={{width:40,height:40,borderRadius:'50%',background:agent.brand_color||'#7C6FFF',display:'flex',alignItems:'center',justifyContent:'center',fontSize:15,fontWeight:800,color:'#fff',flexShrink:0,overflow:'hidden'}}>
            {agent.logo_url?<img src={agent.logo_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:(agent.agent_name?.[0]||'A').toUpperCase()}
          </div>
          <div style={{flex:1}}>
            <div style={{fontSize:16,fontWeight:800,color:'#ECEEF8'}}>{agent.agent_name}</div>
            <div style={{fontSize:12,color:'rgba(255,255,255,.38)',marginTop:2}}>{loading?'Loading…':`${tryons.length} try-on${tryons.length!==1?'s':''}`}</div>
          </div>
          <button onClick={onClose} style={{width:32,height:32,borderRadius:'50%',background:'rgba(255,255,255,.09)',border:'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'rgba(255,255,255,.55)',fontSize:13}}>✕</button>
        </div>
        <div style={{overflowY:'auto',flex:1,padding:'14px 14px 24px'}}>
          {loading?(<div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10}}>{[0,1,2,3].map(i=><div key={i} style={{aspectRatio:'3/4',borderRadius:14,background:'rgba(255,255,255,.05)',opacity:1-i*.15}}/>)}</div>)
            :tryons.length===0?(<div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'70px 20px',gap:12,textAlign:'center'}}><span style={{fontSize:44,opacity:.5}}>🪭</span><div style={{fontSize:15,fontWeight:700,color:'rgba(255,255,255,.4)'}}>No try-ons yet</div></div>)
            :(<div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10}}>
              {tryons.map((t,i)=>{
              const imgSrc = t.result_url || t.image_url || ''
              return (
                <div key={i} style={{aspectRatio:'3/4',borderRadius:14,overflow:'hidden',background:'rgba(255,255,255,.05)',border:'1px solid rgba(255,255,255,.06)'}}>
                  {imgSrc && <img src={imgSrc} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} loading="lazy"
                    onError={e=>e.currentTarget.style.display='none'}/>}
                </div>
              )
            })}
            </div>)}
        </div>
      </div>
    </div>
  )
}

/* ─── Customer Usage Modal ─── */
function CustomerUsageModal({ agent, open, onClose }) {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!open||!agent) return
    setLoading(true)
    apiFetch(`/agents/${agent._id}/user-stats?limit=50`).then(d=>setRows(d.stats||[])).catch(e=>toast(e.message,'error')).finally(()=>setLoading(false))
  }, [open, agent?._id])
  return (
    <Modal open={open} onClose={onClose} title="Customer Usage" footer={<button className="btn btn-secondary" onClick={onClose}>Close</button>}>
      <div style={{fontSize:12,color:'var(--text-3)',marginTop:-8,marginBottom:12}}>{agent?.agent_name} — try-on usage per customer</div>
      {loading?<div style={{padding:20,color:'var(--text-3)',textAlign:'center'}}>Loading…</div>:rows.length===0?<div style={{textAlign:'center',padding:'32px 20px',color:'var(--text-3)'}}>No customer data yet.</div>:(
        <div style={{overflowX:'auto'}}>
          <table style={{width:'100%',borderCollapse:'collapse',fontSize:'12.5px'}}>
            <thead><tr style={{borderBottom:'1px solid var(--border)'}}>{['Mobile','Used','Limit','Remaining'].map(h=><th key={h} style={{padding:8,textAlign:'left',color:'var(--text-3)',fontWeight:600}}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((s,i)=>(
              <tr key={i} style={{borderBottom:'1px solid var(--border)'}}><td style={{padding:8,fontFamily:'var(--mono)'}}>{s.mobile}</td><td style={{padding:8,fontWeight:700}}>{s.used}</td><td style={{padding:8,color:'var(--text-3)'}}>{s.limit||'∞'}</td><td style={{padding:8,color:s.at_limit?'var(--red)':'var(--green)',fontWeight:600}}>{s.at_limit?'At limit':(s.remaining??'∞')}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </Modal>
  )
}

/* ─── Create Wizard ─── */
function CreateWizard({ open, onClose, onCreated }) {
  const toast = useToast()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [d, setD] = useState({bizName:'',category:'mixed',quality:'medium',limitCount:10,limitWindow:'day',agentName:'',color:'#7C6FFF',welcome:'',publish:true,logoB64:null})
  const slug = toSlug(d.bizName)
  const set = patch => setD(prev=>({...prev,...patch}))
  const reset = () => { setStep(1); setD({bizName:'',category:'mixed',quality:'medium',limitCount:10,limitWindow:'day',agentName:'',color:'#7C6FFF',welcome:'',publish:true,logoB64:null}) }

  const next = async () => {
    if(step===1){if(!d.bizName.trim())return toast('Please enter your business name','error');setStep(2)}
    else if(step===2){if(!d.agentName.trim())return toast('Please enter an agent name','error');setStep(3)}
    else{
      setSaving(true)
      try{
        const body={business_name:d.bizName,agent_name:d.agentName,category:d.category,brand_color:d.color,welcome_msg:d.welcome||undefined,quality:d.quality,tryon_limit_per_user:d.limitCount||0,tryon_limit_window:d.limitWindow,logo_base64:d.logoB64||undefined,published:d.publish}
        const created=await apiFetch('/agents',{method:'POST',body:JSON.stringify(body)})
        if(created.error||created.success===false)throw new Error(created.error||'Create failed')
        toast('Agent created! 🎉','success');onCreated(created);reset();onClose()
      }catch(e){toast(e.message,'error')}finally{setSaving(false)}
    }
  }
  const handleLogo=e=>{const f=e.target.files[0];if(!f)return;if(f.size>2097152)return toast('Max 2MB','error');const r=new FileReader();r.onload=ev=>set({logoB64:ev.target.result});r.readAsDataURL(f)}

  return(
    <Modal open={open} onClose={()=>{reset();onClose()}} title="Create New Agent"
      footer={<>{step>1&&<button className="btn btn-secondary" onClick={()=>setStep(s=>s-1)}>← Back</button>}<div style={{flex:1}}/><button className="btn btn-secondary" onClick={()=>{reset();onClose()}}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={next}>{saving?'Creating…':step<3?'Continue →':'Launch Agent 🚀'}</button></>}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:24}}>
        {[1,2,3].map((s,i)=>{
          const borderColor = step>s?'var(--green)':step===s?'var(--accent)':'var(--border-md)'
          const bg = step>s?'var(--green)':step===s?'var(--accent)':'transparent'
          const lineBg = step>s?'var(--green)':'var(--border-md)'
          return (
            <React.Fragment key={s}>
              <div style={{width:28,height:28,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,border:'2px solid '+borderColor,background:bg,color:step>=s?'#fff':'var(--text-3)',flexShrink:0,transition:'var(--t)'}}>{step>s?'✓':s}</div>
              {i<2&&<div style={{flex:1,height:2,background:lineBg,borderRadius:2,transition:'var(--t)'}}/>}
            </React.Fragment>
          )
        })}
      </div>
      {step===1&&(<div style={{display:'flex',flexDirection:'column',gap:16}}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:4}}>Tell us about your boutique</div>
        <div className="field"><label className="field-label">Business Name <span>*</span></label><input className="input" placeholder="e.g. Silk & Style Boutique" value={d.bizName} onChange={e=>set({bizName:e.target.value})}/>{d.bizName&&<div style={{marginTop:6,fontSize:'11.5px',color:'var(--text-3)'}}>URL: <span style={{color:'var(--accent)',fontFamily:'var(--mono)'}}>{slug||'your-boutique'}</span>.{SUBDOMAIN_BASE}</div>}</div>
        <div className="field"><label className="field-label">Category</label><div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginTop:6}}>{CATEGORIES.map(([val,icon,label])=><button key={val} onClick={()=>set({category:val})} style={{padding:'10px 8px',borderRadius:10,border:`1.5px solid ${d.category===val?'var(--accent)':'var(--border-md)'}`,background:d.category===val?'var(--accent-dim)':'var(--surface-2)',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',gap:4}}><span style={{fontSize:20}}>{icon}</span><span style={{fontSize:11,fontWeight:600,color:d.category===val?'var(--accent)':'var(--text-2)'}}>{label}</span></button>)}</div></div>
        <div className="field"><label className="field-label">Try-On Quality</label><div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginTop:6}}>{QUALITY_OPTS.map(([val,icon,label,desc])=><button key={val} onClick={()=>set({quality:val})} style={{padding:'12px 8px',borderRadius:10,border:`1.5px solid ${d.quality===val?'var(--accent)':'var(--border-md)'}`,background:d.quality===val?'var(--accent-dim)':'var(--surface-2)',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',gap:4}}><span style={{fontSize:18}}>{icon}</span><span style={{fontSize:12,fontWeight:700,color:d.quality===val?'var(--accent)':'var(--text)'}}>{label}</span><span style={{fontSize:10,color:'var(--text-3)'}}>{desc}</span></button>)}</div></div>
        <div className="field"><label className="field-label">Per-Customer Try-On Limit 🛡️</label><div style={{display:'flex',gap:8}}><input className="input" type="number" min="0" max="9999" value={d.limitCount} onChange={e=>set({limitCount:parseInt(e.target.value)||0})} style={{maxWidth:100,textAlign:'center',fontFamily:'var(--mono)',fontWeight:700,fontSize:15}}/><select className="input select" value={d.limitWindow} onChange={e=>set({limitWindow:e.target.value})} style={{flex:1}}><option value="day">per day</option><option value="week">per week</option><option value="month">per month</option><option value="total">total</option></select></div>
          {d.limitCount>0?<div style={{marginTop:7,display:'inline-flex',alignItems:'center',gap:4,padding:'2px 8px',borderRadius:20,background:'rgba(245,158,11,.1)',color:'#d97706',border:'1px solid rgba(245,158,11,.25)',fontSize:10,fontWeight:700}}>Max {d.limitCount} try-on{d.limitCount!==1?'s':''} per {d.limitWindow}</div>:<div style={{marginTop:7,display:'inline-flex',alignItems:'center',gap:4,padding:'2px 8px',borderRadius:20,background:'rgba(25,163,122,.1)',color:'#19a37a',border:'1px solid rgba(25,163,122,.25)',fontSize:10,fontWeight:700}}>♾ Unlimited</div>}
          <div className="field-hint">Set to <strong>0</strong> for unlimited.</div></div>
      </div>)}
      {step===2&&(<div style={{display:'flex',flexDirection:'column',gap:16}}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:4}}>Customise your agent</div>
        <div className="field"><label className="field-label">Agent Name <span>*</span></label><input className="input" placeholder="e.g. Priya, StyleBot, Lalitha AI" value={d.agentName} onChange={e=>set({agentName:e.target.value})}/></div>
        <div className="field"><label className="field-label">Agent Logo / Avatar</label>
          <div style={{display:'flex',alignItems:'flex-end',gap:14,marginBottom:6}}>
            <div className="avatar-upload" onClick={()=>document.getElementById('wiz-logo-file').click()} style={{backgroundImage:d.logoB64?`url(${d.logoB64})`:'none',backgroundSize:'cover',backgroundPosition:'center',borderStyle:d.logoB64?'solid':'dashed'}}>{!d.logoB64&&<span>📷</span>}</div>
            <button className="btn btn-secondary btn-sm" onClick={()=>document.getElementById('wiz-logo-file').click()}>Choose File</button>
          </div>
          <input type="file" id="wiz-logo-file" accept="image/*" style={{display:'none'}} onChange={handleLogo}/></div>
        <div className="field"><label className="field-label">Brand Color</label><div className="color-swatches">{COLORS.map(c=><div key={c} className={`color-swatch${d.color===c?' selected':''}`} style={{background:c}} onClick={()=>set({color:c})}/>)}</div></div>
        <div className="field"><label className="field-label">Welcome Message</label><textarea className="textarea" placeholder="Hi! I'm Priya, your personal stylist…" value={d.welcome} onChange={e=>set({welcome:e.target.value})}/></div>
      </div>)}
      {step===3&&(<div style={{display:'flex',flexDirection:'column',gap:12}}>
        <div style={{fontSize:15,fontWeight:700,marginBottom:4}}>Review &amp; launch</div>
        <div className="card"><div className="card-body" style={{display:'flex',alignItems:'center',gap:14}}>
          <div style={{width:52,height:52,borderRadius:14,background:d.color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,fontWeight:800,color:'#fff',flexShrink:0,overflow:'hidden',backgroundImage:d.logoB64?`url(${d.logoB64})`:'none',backgroundSize:'cover',backgroundPosition:'center'}}>{!d.logoB64&&(d.agentName?.[0]||'A').toUpperCase()}</div>
          <div><div style={{fontSize:16,fontWeight:800}}>{d.agentName||'—'}</div><div style={{fontSize:'12.5px',color:'var(--text-2)',marginTop:2}}>{d.bizName||'—'}</div><div style={{marginTop:6,fontSize:12,color:'var(--text-3)'}}>{slug||'your-boutique'}.{SUBDOMAIN_BASE}</div></div>
        </div></div>
        {[['Quality',{low:'Fast ⚡',medium:'Balanced ✨',high:'Premium 💎'}[d.quality]],['Try-On Limit',d.limitCount>0?`${d.limitCount}/${d.limitWindow}`:'Unlimited ♾']].map(([k,v])=>(
          <div key={k} style={{display:'flex',justifyContent:'space-between',padding:'10px 14px',background:'var(--surface-2)',borderRadius:'var(--r-sm)'}}><span style={{color:'var(--text-3)'}}>{k}</span><span style={{fontWeight:600}}>{v}</span></div>
        ))}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 16px',background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:'var(--r-sm)'}}>
          <div><div style={{fontSize:13,fontWeight:600}}>Publish immediately?</div><div style={{fontSize:12,color:'var(--text-3)',marginTop:2}}>Customers can start using it right away.</div></div>
          <label style={{position:'relative',width:44,height:24,flexShrink:0}}>
            <input type="checkbox" checked={d.publish} onChange={e=>set({publish:e.target.checked})} style={{opacity:0,width:0,height:0}}/>
            <div style={{position:'absolute',inset:0,background:d.publish?'var(--green)':'var(--border-md)',borderRadius:12,cursor:'pointer',transition:'var(--t)'}}>
              <div style={{position:'absolute',top:3,left:d.publish?23:3,width:18,height:18,borderRadius:9,background:'#fff',transition:'left .2s',boxShadow:'0 1px 3px rgba(0,0,0,.3)'}}/>
            </div>
          </label>
        </div>
      </div>)}
    </Modal>
  )
}

/* ─── Edit Modal ─── */
function EditModal({ agent, open, onClose, onSaved, onDeleted, onViewTryons, onViewUsage }) {
  const toast = useToast()
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [savingDomain, setSavingDomain] = useState(false)
  const [verifyingDomain, setVerifyingDomain] = useState(false)
  const [domainStatus, setDomainStatus] = useState(null)
  const [logoB64, setLogoB64] = useState(null)

  useEffect(()=>{
    if(agent){setForm({agentName:agent.agent_name||'',bizName:agent.business_name||'',color:agent.brand_color||'#7C6FFF',welcome:agent.welcome_msg||'',quality:agent.quality||'medium',limitCount:agent.tryon_limit_per_user??10,limitWindow:agent.tryon_limit_window||'day',domain:agent.custom_domain||''});setLogoB64(null);setDomainStatus(agent.domain_status||null)}
  },[agent])

  const save=async()=>{setSaving(true);try{const body={agent_name:form.agentName,business_name:form.bizName,welcome_msg:form.welcome,brand_color:form.color,quality:form.quality,tryon_limit_per_user:form.limitCount||0,tryon_limit_window:form.limitWindow,logo_base64:logoB64||undefined};const updated=await apiFetch('/agents/'+agent._id,{method:'PUT',body:JSON.stringify(body)});if(updated.error||updated.success===false)throw new Error(updated.error||'Save failed');toast('Agent updated!','success');onSaved({...agent,...body,...updated})}catch(e){toast(e.message,'error')}finally{setSaving(false)}}
  const del=async()=>{if(!confirm('Delete this agent? Cannot be undone.'))return;try{await apiFetch('/agents/'+agent._id,{method:'DELETE'});toast('Agent deleted','success');onDeleted(agent._id)}catch(e){toast(e.message,'error')}}
  const saveDomain=async()=>{if(!form.domain.trim())return toast('Enter a domain first','error');setSavingDomain(true);try{const r=await apiFetch(`/agents/${agent._id}/custom-domain`,{method:'POST',body:JSON.stringify({domain:form.domain.trim()})});if(r.error||r.success===false)throw new Error(r.error||'Failed');setDomainStatus('pending');onSaved({...agent,custom_domain:form.domain.trim(),domain_status:'pending'});toast('Domain saved! Add the CNAME record, then verify.','success')}catch(e){toast(e.message,'error')}finally{setSavingDomain(false)}}
  const verifyDomain=async()=>{setVerifyingDomain(true);try{const r=await apiFetch(`/agents/${agent._id}/domain-status`);setDomainStatus(r.status);if(r.status==='active')toast('✅ Domain verified and active!','success');else toast('⏳ DNS not yet propagated. Try again in a few minutes.','info')}catch(e){toast(e.message,'error')}finally{setVerifyingDomain(false)}}
  const removeDomain=async()=>{if(!confirm('Remove custom domain?'))return;try{await apiFetch(`/agents/${agent._id}/custom-domain`,{method:'DELETE'});setForm(f=>({...f,domain:''}));setDomainStatus(null);onSaved({...agent,custom_domain:null,domain_status:null});toast('Custom domain removed','success')}catch(e){toast(e.message,'error')}}
  const handleLogo=e=>{const f=e.target.files[0];if(!f)return;if(f.size>2097152)return toast('Max 2MB','error');const r=new FileReader();r.onload=ev=>setLogoB64(ev.target.result);r.readAsDataURL(f)}
  if(!agent)return null

  return(
    <Modal open={open} onClose={onClose} title="Edit Agent"
      footer={<><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={save}>{saving?'Saving…':'Save Changes'}</button></>}>
      <div style={{fontSize:12,color:'var(--text-3)',marginTop:-8,marginBottom:12}}>{agent.agent_name||'Edit Agent'}</div>
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div className="field"><label className="field-label">Agent Name</label><input className="input" value={form.agentName||''} onChange={e=>setForm(f=>({...f,agentName:e.target.value}))}/></div>
        <div className="field"><label className="field-label">Business Name</label><input className="input" value={form.bizName||''} onChange={e=>setForm(f=>({...f,bizName:e.target.value}))}/></div>
        <div className="field"><label className="field-label">Brand Color</label><div className="color-swatches">{COLORS.map(c=><div key={c} className={`color-swatch${form.color===c?' selected':''}`} style={{background:c}} onClick={()=>setForm(f=>({...f,color:c}))}/>)}</div></div>
        <div className="field"><label className="field-label">Agent Logo</label>
          <div style={{display:'flex',alignItems:'center',gap:14}}><div className="avatar-upload" onClick={()=>document.getElementById('edit-logo-file').click()} style={{backgroundImage:logoB64?`url(${logoB64})`:agent.logo_url?`url(${agent.logo_url})`:'none',backgroundSize:'cover',backgroundPosition:'center',borderStyle:logoB64||agent.logo_url?'solid':'dashed'}}>{!logoB64&&!agent.logo_url&&<span>📷</span>}</div><button className="btn btn-secondary btn-sm" onClick={()=>document.getElementById('edit-logo-file').click()}>Change Photo</button></div>
          <input type="file" id="edit-logo-file" accept="image/*" style={{display:'none'}} onChange={handleLogo}/></div>
        <div className="field"><label className="field-label">Welcome Message</label><textarea className="textarea" value={form.welcome||''} onChange={e=>setForm(f=>({...f,welcome:e.target.value}))}/></div>
        <div className="field"><label className="field-label">Try-On Quality</label><div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginTop:6}}>{QUALITY_OPTS.map(([val,icon,label,desc])=><button key={val} onClick={()=>setForm(f=>({...f,quality:val}))} style={{padding:'10px 8px',borderRadius:10,border:`1.5px solid ${form.quality===val?'var(--accent)':'var(--border-md)'}`,background:form.quality===val?'var(--accent-dim)':'var(--surface-2)',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',gap:4}}><span style={{fontSize:18}}>{icon}</span><span style={{fontSize:11,fontWeight:700,color:form.quality===val?'var(--accent)':'var(--text)'}}>{label}</span><span style={{fontSize:10,color:'var(--text-3)'}}>{desc}</span></button>)}</div></div>
        <div>
          <div style={{height:1,background:'var(--border)',margin:'4px 0 12px'}}/><div style={{fontSize:11,fontWeight:700,color:'var(--text-3)',textTransform:'uppercase',letterSpacing:'.08em',marginBottom:10}}>🛡️ Per-Customer Try-On Limit</div>
          <div style={{display:'flex',gap:8}}><input className="input" type="number" min="0" max="9999" value={form.limitCount} onChange={e=>setForm(f=>({...f,limitCount:parseInt(e.target.value)||0}))} style={{maxWidth:100,textAlign:'center',fontFamily:'var(--mono)',fontWeight:700,fontSize:15}}/><select className="input select" value={form.limitWindow} onChange={e=>setForm(f=>({...f,limitWindow:e.target.value})) } style={{flex:1}}><option value="day">per day</option><option value="week">per week</option><option value="month">per month</option><option value="total">total</option></select></div>
          {form.limitCount>0?<div style={{marginTop:7,display:'inline-flex',alignItems:'center',gap:4,padding:'2px 8px',borderRadius:20,background:'rgba(245,158,11,.1)',color:'#d97706',border:'1px solid rgba(245,158,11,.25)',fontSize:10,fontWeight:700}}>Max {form.limitCount}/{ form.limitWindow}</div>:<div style={{marginTop:7,display:'inline-flex',alignItems:'center',gap:4,padding:'2px 8px',borderRadius:20,background:'rgba(25,163,122,.1)',color:'#19a37a',border:'1px solid rgba(25,163,122,.25)',fontSize:10,fontWeight:700}}>♾ Unlimited</div>}
          <div style={{display:'flex',gap:8,marginTop:10}}>
            <button className="btn btn-secondary btn-sm" onClick={()=>{onClose();setTimeout(()=>onViewUsage(agent),100)}}>📊 Customer Usage</button>
            <button className="btn btn-secondary btn-sm" onClick={()=>{onClose();setTimeout(()=>onViewTryons(agent),100)}}>🖼 View Try-Ons</button>
          </div>
        </div>
        <div>
          <div style={{height:1,background:'var(--border)',margin:'4px 0 12px'}}/><div style={{fontSize:11,fontWeight:700,color:'var(--text-3)',textTransform:'uppercase',letterSpacing:'.08em',marginBottom:10}}>🌐 Custom Domain</div>
          <div style={{display:'flex',gap:8,marginBottom:6}}><input className="input" placeholder="shop.yourboutique.com" value={form.domain||''} onChange={e=>setForm(f=>({...f,domain:e.target.value}))} style={{flex:1}}/><button className="btn btn-primary btn-sm" disabled={savingDomain} onClick={saveDomain}>{savingDomain?'Saving…':'Save'}</button></div>
          <div style={{background:'var(--surface-2)',border:'1px solid var(--border-md)',borderRadius:'var(--r)',padding:12,fontFamily:'var(--mono)',fontSize:11,marginBottom:8}}>
            <div style={{display:'grid',gridTemplateColumns:'60px 80px 1fr',gap:8,fontSize:9,fontWeight:700,color:'var(--text-3)',textTransform:'uppercase',borderBottom:'1px solid var(--border)',paddingBottom:6,marginBottom:8}}><span>Type</span><span>Name</span><span>Points To</span></div>
            <div style={{display:'grid',gridTemplateColumns:'60px 80px 1fr',gap:8,alignItems:'center'}}><span>CNAME</span><span style={{color:'var(--accent)'}}>{form.domain?.split('.')?.[0]||'shop'}</span><span style={{color:'var(--accent)',wordBreak:'break-all'}}>boutiquesaas-customerfront.pages.dev</span></div>
          </div>
          {domainStatus&&<div style={{display:'flex',alignItems:'center',gap:8,padding:'9px 12px',borderRadius:'var(--r-sm)',marginBottom:8,background:domainStatus==='active'?'var(--green-dim)':'var(--amber-dim)',border:`1px solid ${domainStatus==='active'?'var(--green-border)':'var(--amber-border)'}`,fontSize:'12.5px',fontWeight:600}}><span>{domainStatus==='active'?'✅':'⏳'}</span><span>{domainStatus==='active'?'Domain verified and active!':'DNS not yet propagated. Try again.'}</span></div>}
          {form.domain&&<div style={{display:'flex',gap:8}}><button className="btn btn-secondary btn-sm" disabled={verifyingDomain} onClick={verifyDomain}>{verifyingDomain?'Checking…':'Verify DNS'}</button><button className="btn btn-sm btn-danger" onClick={removeDomain}>Remove</button></div>}
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 14px',background:'var(--red-dim)',border:'1px solid var(--red-border)',borderRadius:'var(--r-sm)'}}>
          <div><div style={{fontSize:13,fontWeight:700,color:'var(--red)'}}>Delete Agent</div><div style={{fontSize:12,color:'var(--text-2)',marginTop:2}}>Permanently removes this agent and all data.</div></div>
          <button className="btn btn-sm btn-danger" onClick={del}>🗑 Delete</button>
        </div>
      </div>
    </Modal>
  )
}

/* ─── Help Section ─── */
function HelpSection() {
  return (
    <div className="help-section-grid" style={{marginTop:28,padding:'28px 32px',background:'var(--surface)',border:'1.5px solid var(--border)',borderRadius:20,boxShadow:'0 2px 8px rgba(0,0,0,.04)',display:'grid',gridTemplateColumns:'1fr 1px 1fr 1px 1fr 1px 1fr',gap:0,alignItems:'center'}}>
      <div className="help-section-left" style={{paddingRight:24}}>
        <h3 style={{fontSize:15,fontWeight:800,letterSpacing:'-.03em',marginBottom:5}}>Need help creating the perfect agent?</h3>
        <p style={{fontSize:'12.5px',color:'var(--text-2)',marginBottom:16,lineHeight:1.5}}>Check our documentation or watch tutorials.</p>
        <button style={{display:'inline-flex',alignItems:'center',gap:6,padding:'9px 18px',borderRadius:10,border:'1.5px solid var(--border-md)',background:'var(--surface-2)',fontSize:'12.5px',fontWeight:700,color:'var(--text-2)',cursor:'pointer',transition:'all .2s',fontFamily:'var(--font)'}}>Visit Help Center →</button>
      </div>
      {[
        ['rgba(124,111,255,.12)','✨','Best Practices','Learn how to get better try-on results.','View Guide →'],
        ['rgba(59,130,246,.12)','🎥','Video Tutorials','Step-by-step videos to get started.','Watch Now →'],
        ['rgba(34,197,94,.12)','👥','Join Community','Connect with other store owners.','Join Discord →'],
      ].map(([bg,icon,title,desc,link])=>(
        <React.Fragment key={title}>
          <div className="help-section-divider" style={{width:1,height:60,background:'var(--border)',margin:'0 24px'}}/>
          <div className="help-section-item" style={{padding:'4px 0',cursor:'pointer',borderRadius:12}}>
            <div style={{width:36,height:36,borderRadius:10,background:bg,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:11,fontSize:16}}>{icon}</div>
            <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>{title}</div>
            <div style={{fontSize:12,color:'var(--text-3)',lineHeight:1.45,marginBottom:11}}>{desc}</div>
            <div style={{fontSize:12,fontWeight:700,color:'var(--text-3)'}}>{link}</div>
          </div>
        </React.Fragment>
      ))}
    </div>
  )
}

/* ─── Main Page ─── */
export default function Agents() {
  const toast = useToast()
  const [searchParams] = useSearchParams()
  const [agents, setAgents] = useState([])
  const [filtered, setFiltered] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('grid')
  const [search, setSearch] = useState('')
  const [domainFilter, setDomainFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sort, setSort] = useState('created_desc')
  const [createOpen, setCreateOpen] = useState(false)
  const [editAgent, setEditAgent] = useState(null)
  const [tryonAgent, setTryonAgent] = useState(null)
  // Page-level context menu (rendered outside cards so overflow:hidden doesn't clip it)
  const [ctxMenu, setCtxMenu] = useState(null) // null or { x, y, agent }

  const openCtxMenu = (e, agent) => {
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect()
    let top = r.bottom + 6
    let left = r.right - 170
    if (top + 250 > window.innerHeight) top = r.top - 256
    if (left < 8) left = 8
    setCtxMenu({ x: left, y: top, agent })
  }
  const closeCtxMenu = () => setCtxMenu(null)

  const deleteAgentDirect = async (agent) => {
    closeCtxMenu()
    if (!window.confirm(`Delete "${agent.agent_name}"? This cannot be undone.`)) return
    try {
      await apiFetch('/agents/' + agent._id, {method:'DELETE'})
      setAgents(prev => prev.filter(a => a._id !== agent._id))
      toast('Agent deleted', 'success')
    } catch(e) { toast(e.message, 'error') }
  }
  const [usageAgent, setUsageAgent] = useState(null)

  useEffect(()=>{
    apiFetch('/agents').then(d=>{const list=d.agents||[];setAgents(list);setFiltered(list)}).catch(e=>toast(e.message,'error')).finally(()=>setLoading(false))
    if(searchParams.get('create')==='1')setCreateOpen(true)
  },[])

  useEffect(()=>{
    let res=[...agents]
    if(search)res=res.filter(a=>(a.agent_name||'').toLowerCase().includes(search.toLowerCase())||(a.business_name||'').toLowerCase().includes(search.toLowerCase()))
    if(statusFilter==='live')res=res.filter(a=>a.published)
    else if(statusFilter==='paused')res=res.filter(a=>a.paused)
    else if(statusFilter==='draft')res=res.filter(a=>!a.published&&!a.paused)
    if(domainFilter==='custom')res=res.filter(a=>a.custom_domain)
    else if(domainFilter==='subdomain')res=res.filter(a=>!a.custom_domain)
    if(sort==='tryons_desc')res.sort((a,b)=>(b.tryon_count||0)-(a.tryon_count||0))
    else if(sort==='name_asc')res.sort((a,b)=>(a.agent_name||'').localeCompare(b.agent_name||''))
    else if(sort==='updated_desc')res.sort((a,b)=>new Date(b.updated_at||0)-new Date(a.updated_at||0))
    else res.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0))
    setFiltered(res)
  },[agents,search,domainFilter,statusFilter,sort])

  const share=(url,name)=>{if(navigator.share)navigator.share({title:name,url}).catch(()=>{});else navigator.clipboard.writeText(url).then(()=>toast('Link copied!','success'))}

  return(
    <Layout title="Agents">
      <div className="content" style={{maxWidth:1200}}>
        <style>{`@keyframes cardEntrance{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
          .ctx-menu{position:fixed;z-index:999;background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:6px;min-width:170px;box-shadow:0 8px 32px rgba(0,0,0,.12),0 2px 8px rgba(0,0,0,.06);animation:cardEntrance .15s ease both}
          .ctx-item{display:flex;align-items:center;gap:9px;padding:9px 11px;border-radius:9px;font-size:13px;font-weight:500;cursor:pointer;transition:var(--t);color:var(--text-2);user-select:none}
          .ctx-item:hover{background:var(--surface-2);color:var(--text)}
          .ctx-item.danger{color:var(--red)}
          .ctx-item.danger:hover{background:var(--red-dim);color:var(--red)}
          .ctx-divider{height:1px;background:var(--border);margin:4px 0}
          .agents-grid-new{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:24px}.agents-grid-new.list-view{grid-template-columns:1fr}@media(max-width:640px){.agents-grid-new{grid-template-columns:1fr}}
          @media(max-width:640px){
            /* Page header */
            .agents-page-header{flex-direction:column!important;align-items:stretch!important;gap:12px!important}
            .agents-create-btn{width:100%!important;justify-content:center!important}
            /* Onboarding banner expanded body */
            .ob-expanded-body{padding:0 18px 22px!important;flex-direction:column!important}
            .ob-left-content{padding-right:0!important}
            .ob-steps-row{flex-direction:column!important;gap:10px!important;margin-bottom:18px!important}
            .ob-step-item{padding-right:0!important;flex:none!important;width:100%}
            .ob-step-separator{display:none!important}
            .ob-preview-panel{display:none!important}
            /* Toolbar */
            .agents-toolbar{flex-direction:column!important;align-items:stretch!important;gap:8px!important}
            .agents-toolbar-left{flex-wrap:wrap!important;gap:8px!important}
            .agents-toolbar-search{max-width:none!important;flex:1 1 100%!important}
            .agents-toolbar-right{flex-shrink:unset!important;justify-content:space-between!important}
            /* Help section */
            .help-section-grid{grid-template-columns:1fr!important;padding:20px 22px!important;gap:0!important}
            .help-section-divider{display:none!important}
            .help-section-left{padding-right:0!important;border-bottom:1px solid var(--border);padding-bottom:18px;margin-bottom:6px}
            .help-section-item{padding:14px 0 6px!important;border-top:1px solid var(--border)}
          }`}</style>

        {/* Page header */}
        <div className="agents-page-header" style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:16,marginBottom:24}}>
          <div>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:5}}>
              <h1 style={{fontSize:24,fontWeight:800,letterSpacing:'-.05em'}}>Agents</h1>
              <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'4px 11px',borderRadius:20,background:'linear-gradient(135deg,rgba(124,111,255,.15),rgba(99,102,241,.1))',border:'1px solid rgba(124,111,255,.28)',fontSize:11,fontWeight:700,color:'var(--accent)',letterSpacing:'.01em'}}>✦ Your AI Stylists</span>
            </div>
            <p style={{fontSize:'13.5px',color:'var(--text-2)',lineHeight:1.5}}>Your AI agents are the brain behind stunning try-ons.</p>
          </div>
          <button className="agents-create-btn" onClick={()=>setCreateOpen(true)} style={{display:'inline-flex',alignItems:'center',gap:8,padding:'11px 20px',borderRadius:12,background:'linear-gradient(135deg,#7C6FFF,#6366f1)',color:'#fff',fontSize:'13.5px',fontWeight:700,border:'none',cursor:'pointer',transition:'all .2s',whiteSpace:'nowrap',flexShrink:0,fontFamily:'var(--font)',boxShadow:'0 4px 16px rgba(124,111,255,.35)'}}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Create New Agent
          </button>
        </div>

        <OnboardingBanner onCreate={()=>setCreateOpen(true)}/>

        {/* Toolbar */}
        <div className="agents-toolbar" style={{display:'flex',alignItems:'center',gap:10,marginBottom:20,flexWrap:'wrap'}}>
          <div className="agents-toolbar-left" style={{display:'flex',alignItems:'center',gap:10,flex:1,minWidth:0}}>
            <div className="agents-toolbar-search" style={{display:'flex',alignItems:'center',gap:8,background:'var(--surface)',border:'1.5px solid var(--border)',borderRadius:11,padding:'0 14px',height:40,minWidth:200,flex:1,maxWidth:300,transition:'all .2s'}}>
              <svg width="14" height="14" fill="none" stroke="var(--text-3)" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search agents by name..." style={{flex:1,background:'none',border:'none',outline:'none',fontSize:13,color:'var(--text)',fontFamily:'var(--font)'}}/>
            </div>
            <select value={domainFilter} onChange={e=>setDomainFilter(e.target.value)} style={{height:40,padding:'0 30px 0 14px',borderRadius:11,border:'1.5px solid var(--border)',background:'var(--surface)',fontSize:'12.5px',fontWeight:600,color:'var(--text-2)',cursor:'pointer',transition:'all .2s',outline:'none',fontFamily:'var(--font)',appearance:'none',backgroundImage:`url("data:image/svg+xml,%3Csvg width='10' height='6' fill='none' stroke='%239EA3BB' stroke-width='2' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E")`,backgroundRepeat:'no-repeat',backgroundPosition:'right 12px center'}}>
              <option value="">All Domains</option><option value="custom">Custom Domain</option><option value="subdomain">Subdomain Only</option>
            </select>
            <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} style={{height:40,padding:'0 30px 0 14px',borderRadius:11,border:'1.5px solid var(--border)',background:'var(--surface)',fontSize:'12.5px',fontWeight:600,color:'var(--text-2)',cursor:'pointer',outline:'none',fontFamily:'var(--font)',appearance:'none',backgroundImage:`url("data:image/svg+xml,%3Csvg width='10' height='6' fill='none' stroke='%239EA3BB' stroke-width='2' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E")`,backgroundRepeat:'no-repeat',backgroundPosition:'right 12px center'}}>
              <option value="">All Status</option><option value="live">Live</option><option value="paused">Paused</option><option value="draft">Draft</option>
            </select>
          </div>
          <div className="agents-toolbar-right" style={{display:'flex',alignItems:'center',gap:10,flexShrink:0}}>
            <div style={{display:'flex',alignItems:'center',gap:6,background:'var(--surface)',border:'1.5px solid var(--border)',borderRadius:11,padding:'0 12px 0 14px',height:40,fontSize:'12.5px',fontWeight:600,color:'var(--text-2)'}}>
              <span style={{color:'var(--text-3)',whiteSpace:'nowrap',fontSize:12}}>Sort:</span>
              <select value={sort} onChange={e=>setSort(e.target.value)} style={{background:'none',border:'none',outline:'none',fontFamily:'var(--font)',fontSize:'12.5px',fontWeight:600,color:'var(--text)',cursor:'pointer',appearance:'none',backgroundImage:`url("data:image/svg+xml,%3Csvg width='10' height='6' fill='none' stroke='%239EA3BB' stroke-width='2' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E")`,backgroundRepeat:'no-repeat',backgroundPosition:'right 0 center',paddingRight:16}}>
                <option value="created_desc">Recently Created</option><option value="tryons_desc">Most Try-Ons</option><option value="name_asc">Name A–Z</option><option value="updated_desc">Last Updated</option>
              </select>
            </div>
            <div style={{display:'flex',alignItems:'center',border:'1.5px solid var(--border)',borderRadius:11,overflow:'hidden',background:'var(--surface)'}}>
              {[['grid',<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>],['list',<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3" cy="6" r="1.5" fill="currentColor" stroke="none"/><circle cx="3" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="3" cy="18" r="1.5" fill="currentColor" stroke="none"/></svg>]].map(([v,icon])=>(
                <button key={v} onClick={()=>setView(v)} style={{width:40,height:40,border:'none',background:view===v?'var(--accent-dim)':'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:view===v?'var(--accent)':'var(--text-3)',transition:'var(--t)'}}>{icon}</button>
              ))}
            </div>
          </div>
        </div>

        {loading?(
          <div className="agents-grid-new">{[0,1,2,3].map(i=><div key={i} className="skel" style={{height:340,borderRadius:22,opacity:1-i*.15}}/>)}</div>
        ):filtered.length===0?(
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'80px 24px',textAlign:'center',minHeight:380}}>
            <h2 style={{fontSize:20,fontWeight:800,letterSpacing:'-.03em',margin:'24px 0 8px'}}>{agents.length===0?'No agents yet':'No agents found'}</h2>
            <p style={{fontSize:'13.5px',color:'var(--text-2)',marginBottom:24,maxWidth:340,lineHeight:1.6}}>{agents.length===0?'Create your first AI stylist agent to get started.':'Try a different search or filter.'}</p>
            {agents.length===0&&<button onClick={()=>setCreateOpen(true)} style={{display:'inline-flex',alignItems:'center',gap:8,padding:'11px 20px',borderRadius:12,background:'linear-gradient(135deg,#7C6FFF,#6366f1)',color:'#fff',fontSize:'13.5px',fontWeight:700,border:'none',cursor:'pointer',fontFamily:'var(--font)'}}>+ Create New Agent</button>}
          </div>
        ):(
          <div className={`agents-grid-new${view==='list'?' list-view':''}`}>
            {filtered.map(a=><AgentCard key={a._id} agent={a} view={view} onEdit={()=>setEditAgent(a)} onShare={share} onOpenTryon={()=>setTryonAgent(a)} onCtxMenu={openCtxMenu}/>)}
          </div>
        )}

        {agents.length > 0 && <HelpSection/>}

        <CreateWizard open={createOpen} onClose={()=>setCreateOpen(false)} onCreated={a=>setAgents(prev=>[a,...prev])}/>
        <EditModal agent={editAgent} open={!!editAgent} onClose={()=>setEditAgent(null)}
          onSaved={u=>{setAgents(prev=>prev.map(a=>a._id===u._id?u:a));setEditAgent(null)}}
          onDeleted={id=>{setAgents(prev=>prev.filter(a=>a._id!==id));setEditAgent(null)}}
          onViewTryons={a=>setTryonAgent(a)} onViewUsage={a=>setUsageAgent(a)}/>
        <TryonSheet agent={tryonAgent} open={!!tryonAgent} onClose={()=>setTryonAgent(null)}/>

        {/* ── Page-level Context Menu — outside cards, no clipping ── */}
        {ctxMenu && (() => {
          const a = ctxMenu.agent
          const aUrl = a?.published && (a.custom_domain
            ? 'https://'+a.custom_domain
            : a.slug ? `https://${a.slug}.boutiquesaas.aasaitech.in` : null)
          return (
            <>
              {/* Invisible backdrop to catch outside clicks */}
              <div onClick={closeCtxMenu} style={{position:'fixed',inset:0,zIndex:998}}/>
              <div className="ctx-menu open" style={{position:'fixed',top:ctxMenu.y,left:ctxMenu.x,zIndex:999}}>
                <div className="ctx-item" onClick={()=>{setEditAgent(a);closeCtxMenu()}}>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  Edit Agent
                </div>
                <div className="ctx-item" onClick={()=>{setTryonAgent(a);closeCtxMenu()}}>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                  View Try-Ons
                </div>
                <div className="ctx-item" onClick={()=>{
                  if(aUrl) navigator.clipboard.writeText(aUrl).then(()=>toast('URL copied!','success')).catch(()=>{})
                  else toast('Agent not published yet','info')
                  closeCtxMenu()
                }}>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
                  Copy URL
                </div>
                {aUrl && (
                  <div className="ctx-item" onClick={()=>{window.open(aUrl,'_blank');closeCtxMenu()}}>
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                    Open Agent
                  </div>
                )}
                <div className="ctx-divider"/>
                <div className="ctx-item danger" onClick={()=>deleteAgentDirect(a)}>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
                  Delete Agent
                </div>
              </div>
            </>
          )
        })()}
        <CustomerUsageModal agent={usageAgent} open={!!usageAgent} onClose={()=>setUsageAgent(null)}/>
      </div>
    </Layout>
  )
}
