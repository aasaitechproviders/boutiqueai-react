import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch, fmtNum, fmtRelative } from '../utils/api'
import { useAuth, PLAN_LABELS } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Layout from '../components/Layout'

const CIRC = 2 * Math.PI * 42

function setDonutArcs(balance, used, totalAllotted) {
  balance = Math.max(0, Number(balance)||0)
  used = Math.max(0, Number(used)||0)
  totalAllotted = Math.max(0, Number(totalAllotted)||0)
  if (!totalAllotted) totalAllotted = balance + used
  if (totalAllotted < balance) totalAllotted = balance
  const remFrac = totalAllotted > 0 ? Math.min(1, balance / totalAllotted) : 1
  const remArc = remFrac * CIRC
  const usedArc = CIRC - remArc
  return { remArc, usedArc, remFrac, balance, used, totalAllotted }
}

function computeTrend(dailyStats) {
  const today = new Date()
  const day = d => new Date(today.getTime() - d*86400000).toISOString().slice(0,10)
  const map = {};(dailyStats||[]).forEach(s=>{map[s._id]=s.count||0})
  let curr=0, prev=0
  for(let i=0;i<7;i++) curr+=(map[day(i)]||0)
  for(let i=7;i<14;i++) prev+=(map[day(i)]||0)
  if(!prev) return curr>0?100:0
  return Math.round((curr-prev)/prev*100)
}

function buildActivity(d, agents) {
  const ago = iso => { if(!iso) return ''; const diff=Date.now()-new Date(iso).getTime(); if(diff<60000) return 'just now'; if(diff<3600000) return Math.floor(diff/60000)+'m ago'; if(diff<86400000) return Math.floor(diff/3600000)+'h ago'; return Math.floor(diff/86400000)+'d ago' }
  const items=[]
  if(d.today_count>0) items.push({dot:'#f87171',text:`${d.quality_breakdown?.high?.count>0?'High quality':'Balanced quality'} try-on${d.today_count>1?'s':''} generated today`,time:'today'})
  ;(agents||[]).slice(0,2).forEach(a=>items.push({dot:'#60A5FA',text:`Agent "${a.agent_name||'Agent'}" ${a.published?'is live':'created'}`,time:ago(a.updated_at||a.created_at)}))
  if(d.chats_count>0) items.push({dot:'#7C6FFF',text:`${d.chats_count} conversation${d.chats_count>1?'s':''} with customers`,time:'this period'})
  const cs=d.credits_stats||{}
  if(cs.total_used>0) items.push({dot:'#4ade80',text:`${cs.total_used} credit${cs.total_used!==1?'s':''} used across all try-ons`,time:'total'})
  if(!items.length) items.push({dot:'#7C6FFF',text:'Welcome to BoutiqueAI! Create your first agent.',time:'now'})
  return items.slice(0,5)
}

export default function Dashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const chartRef = useRef(null)
  const chartInstance = useRef(null)
  const [data, setData] = useState(null)
  const [customers, setCustomers] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([apiFetch('/dashboard'), apiFetch('/owner/customers?limit=1')])
      .then(([d, cd]) => { setData(d); setCustomers(cd?.total||0) })
      .catch(e=>toast(e.message,'error')).finally(()=>setLoading(false))
  }, [])

  useEffect(() => {
    if (!data || !chartRef.current) return
    import('chart.js').then(({Chart, registerables}) => {
      Chart.register(...registerables)
      if (chartInstance.current) chartInstance.current.destroy()
      const last14 = Array.from({length:14},(_,i)=>{const dt=new Date();dt.setDate(dt.getDate()-(13-i));return dt.toISOString().slice(0,10)})
      const statMap={};(data.daily_stats||[]).forEach(s=>{statMap[s._id]=s.count||0})
      const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
      const labels=last14.map(d=>{const[,m,dd]=d.split('-');return months[parseInt(m)-1]+' '+parseInt(dd)})
      const values=last14.map(d=>statMap[d]||0)
      const isDark=document.documentElement.getAttribute('data-theme')==='dark'
      chartInstance.current = new Chart(chartRef.current.getContext('2d'),{
        type:'line',data:{labels,datasets:[{data:values,fill:true,tension:0.45,
          backgroundColor:ctx=>{const g=ctx.chart.ctx.createLinearGradient(0,0,0,ctx.chart.height);g.addColorStop(0,'rgba(124,111,255,.18)');g.addColorStop(1,'rgba(124,111,255,.01)');return g},
          borderColor:'rgba(124,111,255,.9)',borderWidth:2,pointBackgroundColor:'#7C6FFF',pointBorderColor:'#fff',pointBorderWidth:2,pointRadius:3,pointHoverRadius:5}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{backgroundColor:isDark?'#0C0E16':'#fff',titleColor:isDark?'#878BAA':'#5A5E78',bodyColor:isDark?'#ECEDF4':'#0F1117',borderColor:isDark?'rgba(255,255,255,.08)':'rgba(0,0,0,.07)',borderWidth:1,padding:10,cornerRadius:8,callbacks:{label:ctx=>` ${ctx.parsed.y} try-on${ctx.parsed.y!==1?'s':''}`}}},
          scales:{x:{grid:{display:false},ticks:{color:isDark?'#474B65':'#9EA3BB',font:{size:10,family:'Plus Jakarta Sans'},maxRotation:0,maxTicksLimit:8}},y:{grid:{color:isDark?'rgba(255,255,255,.04)':'rgba(0,0,0,.04)'},ticks:{color:isDark?'#474B65':'#9EA3BB',font:{size:10,family:'Plus Jakarta Sans'},precision:0},beginAtZero:true}}}
      })
    })
    return () => chartInstance.current?.destroy()
  }, [data])

  const cs = data?.credits_stats || {}
  const balance = Math.max(0, Number(cs.balance)||0)
  const used = Math.max(0, Number(cs.total_used)||0)
  const totalAllotted = Math.max(0, Number(cs.total_allotted)||0)
  const donut = setDonutArcs(balance, used, totalAllotted || balance+used)
  const qb = data?.quality_breakdown || {}
  const qLow=(qb.low?.count||0), qMed=(qb.medium?.count||0), qHi=(qb.high?.count||0), qTot=qLow+qMed+qHi
  const pct = n => qTot>0?Math.round(n/qTot*100):0
  const tryonTrend = computeTrend(data?.daily_stats)
  const chartTotal = (data?.daily_stats||[]).reduce((a,s)=>a+(s.count||0),0)
  const activity = data ? buildActivity(data, data.recent_agents) : []
  const plan = user?.plan||'free'
  const showUpgrade = plan==='free'||plan==='starter'

  const hr = new Date().getHours()
  const greeting = (hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+', '+(user?.name?.split(' ')[0]||'there')+' 👋'
  const now=new Date(), from=new Date(now); from.setDate(now.getDate()-13)
  const fmtD = d=>d.toLocaleDateString('en-IN',{day:'numeric',month:'short'})
  const dateRange = fmtD(from)+' – '+fmtD(now)+', '+now.getFullYear()

  const remPct = donut.totalAllotted>0?Math.round(donut.remFrac*100):100
  const usedPct = 100-remPct

  return (
    <Layout title="Dashboard">
      <div className="content" style={{maxWidth:1200}}>
        <style>{`
          .dash-grid-new{display:grid;grid-template-columns:1fr 340px;gap:20px;align-items:start}
          .dash-left{display:flex;flex-direction:column;gap:20px}
          .dash-right{display:flex;flex-direction:column;gap:16px;position:sticky;top:68px}
          .dash-bottom-row{display:grid;grid-template-columns:1fr 1fr;gap:20px}
          .chart-stats-row{display:grid;grid-template-columns:1fr 1px 1fr 1px 1fr 1px 1fr;border-top:1px solid var(--border)}
          .chart-stat-cell{padding:13px 18px;display:flex;flex-direction:column;gap:2px}
          .chart-stat-num{font-size:18px;font-weight:800;font-family:var(--mono);letter-spacing:-.04em;line-height:1}
          .chart-stat-lbl{font-size:11px;color:var(--text-3);font-weight:500}
          .stat-card{position:relative;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px 14px 16px 16px;display:flex;flex-direction:row;align-items:center;gap:14px;transition:var(--t);box-shadow:var(--sh-sm);overflow:hidden}
          .stat-card:hover{box-shadow:var(--sh);transform:translateY(-1px)}
          .stat-icon-box{width:52px;height:52px;border-radius:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center}
          .stat-num{font-size:27px;font-weight:800;letter-spacing:-.05em;line-height:1;font-family:var(--mono);margin-bottom:4px}
          .stat-label{font-size:12.5px;font-weight:600;color:var(--text);line-height:1.3}
          .stat-sublabel{font-size:11px;color:var(--text-3);margin-top:2px}
          .stat-trend{position:absolute;top:13px;right:13px;display:inline-flex;align-items:center;gap:2px;padding:2px 7px;border-radius:20px;font-size:10.5px;font-weight:700;white-space:nowrap}
          .stat-trend-up{background:rgba(74,222,128,.12);color:#16a34a}
          .stat-trend-down{background:rgba(248,113,113,.12);color:#dc2626}
          .stat-trend-flat{background:var(--surface-3);color:var(--text-3)}
          .quick-action-btn{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2);cursor:pointer;transition:var(--t);text-decoration:none;color:var(--text)}
          .quick-action-btn:hover{background:var(--accent-dim);border-color:rgba(124,111,255,.25);transform:translateY(-1px);box-shadow:var(--sh-sm)}
          .qa-icon{width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
          .activity-item{display:flex;align-items:flex-start;gap:10px;padding:10px 20px;border-bottom:1px solid var(--border)}
          .activity-item:last-child{border-bottom:none}
          .help-center-row{display:flex;align-items:center;gap:11px;padding:12px 14px 14px;border-top:1px solid var(--border);margin-top:12px;cursor:pointer;text-decoration:none;color:var(--text);transition:var(--t)}
          .help-center-row:hover .help-title{color:var(--accent)}

          /* ── Desktop responsive ── */
          @media(max-width:1050px){.dash-grid-new{grid-template-columns:1fr}.dash-right{position:static;display:grid;grid-template-columns:1fr 1fr;gap:16px}}
          @media(max-width:860px){.dash-bottom-row{grid-template-columns:1fr}.dash-right{grid-template-columns:1fr}}
          @media(max-width:760px){.stats-row{grid-template-columns:1fr 1fr}}
          @media(max-width:560px){
            .stats-row{grid-template-columns:1fr 1fr;gap:10px}
            .dash-page-header{flex-direction:column;align-items:flex-start;gap:10px}

            /* Stat card: smaller on mobile */
            .stat-card{padding:12px 10px 12px 12px;gap:10px}
            .stat-icon-box{width:40px;height:40px;border-radius:11px}
            .stat-icon-box svg{width:18px;height:18px}
            .stat-num{font-size:22px;margin-bottom:2px}
            .stat-label{font-size:11.5px}
            .stat-sublabel{font-size:10px}
            .stat-trend{font-size:9.5px;padding:2px 5px;top:9px;right:9px}

            /* Chart stats: 2x2 grid, hide dividers */
            .chart-stats-row{grid-template-columns:1fr 1fr}
            .chart-stat-divider{display:none}
            .chart-stat-cell{border-left:none!important;padding:11px 14px}
            .chart-stat-num{font-size:16px}
          }
          /* ── Upgrade banner mobile ── */
          @media(max-width:640px){
            .upgrade-banner-inner{flex-direction:column!important;align-items:flex-start!important;padding:18px 20px!important;gap:14px!important}
            .upgrade-banner-robot{display:none!important}
            .upgrade-banner-btn{align-self:stretch;justify-content:center}
          }
        `}</style>

        {/* Page header */}
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:16,marginBottom:22}} className="dash-page-header">
          <div>
            <h1 style={{fontSize:22,fontWeight:800,letterSpacing:'-.04em',lineHeight:1.2,marginBottom:4}}>{greeting}</h1>
            <p style={{fontSize:13,color:'var(--text-2)'}}>Here's what's happening with your store today.</p>
          </div>
          <button style={{display:'inline-flex',alignItems:'center',gap:8,padding:'7px 14px',borderRadius:10,border:'1px solid var(--border)',background:'var(--surface)',fontSize:'12.5px',fontWeight:600,color:'var(--text-2)',cursor:'pointer',whiteSpace:'nowrap',flexShrink:0,marginTop:2}}>
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {dateRange}
            <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
        </div>

        {/* Stats row — NO inline gridTemplateColumns; CSS class + media queries handle responsiveness */}
        <div className="stats-row">
          {[
            {icon:<svg width="22" height="22" fill="none" stroke="#7C6FFF" strokeWidth="1.7" viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="3"/><rect x="8" y="4" width="8" height="5" rx="2"/><circle cx="9" cy="14" r="1.5" fill="#7C6FFF" stroke="none"/><circle cx="15" cy="14" r="1.5" fill="#7C6FFF" stroke="none"/><path d="M10 17.5h4" strokeLinecap="round"/><line x1="4" y1="12" x2="2" y2="12" strokeLinecap="round"/><line x1="20" y1="12" x2="22" y2="12" strokeLinecap="round"/></svg>,
              bgColor:'rgba(124,111,255,.13)',val:loading?'—':fmtNum(data?.agents_count||0),lbl:'Total Agents',sub:'Active agents',trend:data?.agents_count>0?'↑ 100%':'— 0%',trendCls:data?.agents_count>0?'stat-trend-up':'stat-trend-flat'},
            {icon:<svg width="22" height="22" fill="none" stroke="#3B82F6" strokeWidth="1.7" viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>,
              bgColor:'rgba(59,130,246,.13)',val:loading?'—':fmtNum(data?.tryons_count||0),lbl:'Try-Ons Generated',sub:'In last 14 days',trend:tryonTrend>0?`↑ ${tryonTrend}%`:tryonTrend<0?`↓ ${Math.abs(tryonTrend)}%`:'— 0%',trendCls:tryonTrend>0?'stat-trend-up':tryonTrend<0?'stat-trend-down':'stat-trend-flat'},
            {icon:<svg width="22" height="22" fill="none" stroke="#14b8a6" strokeWidth="1.7" viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
              bgColor:'rgba(20,184,166,.13)',val:loading?'—':fmtNum(data?.chats_count||0),lbl:'Total Conversations',sub:'In last 14 days',trend:'— 0%',trendCls:'stat-trend-flat'},
            {icon:<svg width="22" height="22" fill="none" stroke="#ec4899" strokeWidth="1.7" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
              bgColor:'rgba(236,72,153,.13)',val:loading?'—':fmtNum(customers),lbl:'Total Customers',sub:'Across all agents',trend:customers>0?'↑ 25%':'— 0%',trendCls:customers>0?'stat-trend-up':'stat-trend-flat'},
          ].map((c,i)=>(
            <div key={i} className="stat-card">
              <div className="stat-icon-box" style={{background:c.bgColor}}>{c.icon}</div>
              <div style={{flex:1,minWidth:0}}>
                <div className="stat-num">{c.val}</div>
                <div className="stat-label">{c.lbl}</div>
                <div className="stat-sublabel">{c.sub}</div>
              </div>
              <span className={`stat-trend ${c.trendCls}`}>{c.trend}</span>
            </div>
          ))}
        </div>

        {/* Main grid */}
        <div className="dash-grid-new">
          <div className="dash-left">
            {/* Chart card */}
            <div className="card">
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'18px 20px 0'}}>
                <span style={{fontSize:14,fontWeight:700}}>Try-Ons Overview</span>
                <button style={{display:'inline-flex',alignItems:'center',gap:6,padding:'5px 12px',borderRadius:8,border:'1px solid var(--border)',background:'var(--surface-2)',fontSize:12,fontWeight:600,color:'var(--text-2)',cursor:'pointer'}}>
                  Last 14 days <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
              </div>
              <div style={{height:200,padding:'14px 20px 8px',position:'relative'}}>
                {loading?<div className="skel" style={{height:'100%',borderRadius:8}}/>:<canvas ref={chartRef}/>}
              </div>
              {/* Chart stats — dividers get .chart-stat-divider and are hidden on mobile */}
              <div className="chart-stats-row">
                {[['var(--text)',chartTotal,'Total Try-Ons'],['#7C6FFF',qHi,'High Quality'],['#f59e0b',qMed,'Medium Quality'],['#f87171',qLow,'Low Quality']].map(([color,val,lbl],i)=>(
                  <>
                    <div key={lbl} className="chart-stat-cell" style={i>0?{borderLeft:`3px solid ${color}`}:{}}>
                      <div className="chart-stat-num" style={{color}}>{val}</div>
                      <div className="chart-stat-lbl">{lbl}</div>
                    </div>
                    {i<3&&<div key={`d${i}`} className="chart-stat-divider" style={{background:'var(--border)'}}/>}
                  </>
                ))}
              </div>
            </div>

            {/* Bottom 2-col */}
            <div className="dash-bottom-row">
              {/* Quality */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Try-Ons by Quality</div>
                  <button className="btn-ghost" style={{fontSize:12,padding:'4px 8px'}} onClick={()=>navigate('/credits')}>View Details</button>
                </div>
                <p style={{fontSize:'11.5px',color:'var(--text-3)',padding:'0 20px 14px',marginTop:-6}}>Breakdown of try-ons by quality tier</p>
                <div style={{padding:'0 20px 16px'}}>
                  <div style={{display:'flex',height:10,borderRadius:99,overflow:'hidden',gap:2,marginBottom:16}}>
                    <div style={{background:'#4ade80',width:pct(qLow)+'%',borderRadius:3,transition:'width .6s'}}/>
                    <div style={{background:'#f59e0b',width:pct(qMed)+'%',borderRadius:3,transition:'width .6s'}}/>
                    <div style={{background:'#f87171',width:pct(qHi)+'%',borderRadius:3,transition:'width .6s'}}/>
                  </div>
                  {[['#4ade80','Low Quality',qLow],['#f59e0b','Medium Quality',qMed],['#f87171','High Quality',qHi]].map(([color,label,val])=>(
                    <div key={label} style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:9}}>
                      <div style={{display:'flex',alignItems:'center',gap:7}}><span style={{width:8,height:8,borderRadius:'50%',background:color,display:'block',flexShrink:0}}/><span style={{fontSize:12,fontWeight:600,color:'var(--text-2)'}}>{label}</span></div>
                      <div><span style={{fontSize:12,fontWeight:700,fontFamily:'var(--mono)'}}>{val}</span><span style={{fontSize:'10.5px',color:'var(--text-3)',marginLeft:2}}>({pct(val)}%)</span></div>
                    </div>
                  ))}
                  <div style={{borderTop:'1px solid var(--border)',paddingTop:10,marginTop:2,display:'flex',justifyContent:'space-between',fontSize:12,fontWeight:700}}>
                    <span style={{color:'var(--text-3)',fontWeight:500}}>Total</span><span style={{fontFamily:'var(--mono)'}}>{qTot}</span>
                  </div>
                </div>
              </div>

              {/* Activity */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Recent Activity</div>
                  <button className="btn-ghost" style={{fontSize:12,padding:'4px 8px'}} onClick={()=>navigate('/conversations')}>View All</button>
                </div>
                <div>
                  {loading?[0,1,2].map(i=><div key={i} style={{padding:'10px 20px',borderBottom:'1px solid var(--border)'}}><div className="skel" style={{height:34,borderRadius:8,opacity:1-i*.2}}/></div>):
                    activity.map((item,i)=>(
                      <div key={i} className="activity-item">
                        <span style={{width:8,height:8,borderRadius:'50%',background:item.dot,flexShrink:0,marginTop:4,display:'block'}}/>
                        <span style={{flex:1,fontSize:'12.5px',fontWeight:500,color:'var(--text-2)',lineHeight:1.4}}>{item.text}</span>
                        <span style={{fontSize:11,color:'var(--text-3)',whiteSpace:'nowrap',marginTop:1}}>{item.time}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="dash-right">
            {/* Credits card */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">
                  <svg width="14" height="14" fill="none" stroke="var(--accent)" strokeWidth="2.2" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  Credits &amp; Usage
                </div>
                <button className="btn-ghost" style={{fontSize:12,padding:'4px 8px'}} onClick={()=>navigate('/payments')}>View Plans</button>
              </div>
              <div style={{padding:'18px 20px'}}>
                <div style={{display:'flex',alignItems:'center',gap:20,marginBottom:16}}>
                  {/* Donut */}
                  <div style={{position:'relative',width:110,height:110,flexShrink:0}}>
                    <svg width="110" height="110" viewBox="0 0 110 110" style={{transform:'rotate(-90deg)',display:'block'}}>
                      <circle cx="55" cy="55" r="42" fill="none" stroke="var(--surface-3)" strokeWidth="11"/>
                      {donut.usedArc > 1 && <circle cx="55" cy="55" r="42" fill="none" stroke="#ef4444" strokeWidth="11" strokeLinecap="butt"
                        strokeDasharray={`${donut.usedArc.toFixed(2)} ${(CIRC-donut.usedArc).toFixed(2)}`}
                        strokeDashoffset={`${-donut.remArc.toFixed(2)}`} style={{transition:'all .7s ease'}}/>}
                      <circle cx="55" cy="55" r="42" fill="none" stroke="var(--accent)" strokeWidth="11" strokeLinecap="butt"
                        strokeDasharray={`${donut.remArc.toFixed(2)} ${(CIRC-donut.remArc).toFixed(2)}`}
                        style={{transition:'stroke-dasharray .7s ease'}}/>
                    </svg>
                    <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}>
                      <div style={{fontSize:21,fontWeight:800,fontFamily:'var(--mono)',letterSpacing:'-.04em',lineHeight:1}}>{balance.toLocaleString('en-IN')}</div>
                      <div style={{fontSize:9,textTransform:'uppercase',letterSpacing:'.07em',fontWeight:600,color:'var(--text-3)',marginTop:3,textAlign:'center',lineHeight:1.3}}>CREDITS<br/>LEFT</div>
                    </div>
                  </div>
                  {/* Legend */}
                  <div style={{flex:1,display:'flex',flexDirection:'column',gap:9}}>
                    {[['#ef4444','Used',used,usedPct],['var(--accent)','Remaining',balance,remPct]].map(([color,label,val,p])=>(
                      <div key={label} style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                        <div style={{display:'flex',alignItems:'center',gap:7}}><span style={{width:8,height:8,borderRadius:'50%',background:color,flexShrink:0,display:'block'}}/><span style={{fontSize:12,color:'var(--text-2)',fontWeight:500}}>{label}</span></div>
                        <div><span style={{fontSize:'12.5px',fontWeight:700,fontFamily:'var(--mono)'}}>{val.toLocaleString('en-IN')}</span><span style={{fontSize:'10.5px',color:'var(--text-3)',marginLeft:2}}>({p}%)</span></div>
                      </div>
                    ))}
                    <div style={{borderTop:'1px solid var(--border)',paddingTop:11,marginTop:2,display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:13}}>
                      <span style={{color:'var(--text-3)',fontWeight:500}}>Total</span>
                      <span style={{fontWeight:700,fontFamily:'var(--mono)'}}>{donut.totalAllotted.toLocaleString('en-IN')} Credits</span>
                    </div>
                  </div>
                </div>
                <button onClick={()=>navigate('/payments')} style={{display:'flex',alignItems:'center',justifyContent:'center',gap:7,width:'100%',padding:12,borderRadius:10,background:'linear-gradient(135deg,var(--accent),var(--accent-3))',color:'#fff',fontSize:'13.5px',fontWeight:700,border:'none',cursor:'pointer',marginTop:0,boxShadow:'0 4px 16px rgba(124,111,255,.3)',transition:'var(--t)'}}>
                  <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  Top Up Credits
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <div className="card-header"><div className="card-title">Quick Actions</div></div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,padding:'14px 14px 0'}}>
                {[
                  [()=>navigate('/agents?create=1'),'rgba(124,111,255,.15)','#7C6FFF','M12 5v14M5 12h14','Create New Agent'],
                  [()=>navigate('/conversations'),'rgba(124,111,255,.15)','#7C6FFF','M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z','View Conversations'],
                  [()=>navigate('/payments'),'rgba(217,119,6,.12)','#d97706','M1 4h22a0 0 0 000 0v16H1V4z M1 10h22','Billing & Plans'],
                  [()=>navigate('/account'),'var(--surface-3)','var(--text-2)','M12 12m-3 0a3 3 0 106 0 3 3 0 00-6 0','Account Settings'],
                ].map(([onClick,bg,color,path,label])=>(
                  <div key={label} className="quick-action-btn" onClick={onClick}>
                    <div className="qa-icon" style={{background:bg}}>
                      <svg width="15" height="15" fill="none" stroke={color} strokeWidth="2.5" viewBox="0 0 24 24"><path d={path}/></svg>
                    </div>
                    <span style={{fontSize:'11.5px',fontWeight:600,lineHeight:1.3}}>{label}</span>
                  </div>
                ))}
              </div>
              <div className="help-center-row" onClick={()=>navigate('/account')}>
                <div style={{width:34,height:34,borderRadius:9,background:'linear-gradient(135deg,#f59e0b,#d97706)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                  <svg width="15" height="15" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17" strokeLinecap="round" strokeWidth="3"/></svg>
                </div>
                <div>
                  <div className="help-title" style={{fontSize:13,fontWeight:700}}>Explore Help Center</div>
                  <div style={{fontSize:11,color:'var(--text-3)',marginTop:1}}>Get help and learn more</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upgrade banner — upgrade-banner-inner + upgrade-banner-robot classes for mobile */}
        {showUpgrade && (
          <div style={{marginTop:20,borderRadius:16,background:'linear-gradient(135deg,#3730a3 0%,#5b21b6 55%,#7c3aed 100%)',overflow:'hidden',position:'relative'}}>
            <div className="upgrade-banner-inner" style={{display:'flex',flexDirection:'row',alignItems:'center',gap:18,padding:'20px 24px',position:'relative',zIndex:1}}>
              <div style={{content:'',position:'absolute',top:-60,left:'40%',width:200,height:200,background:'rgba(255,255,255,.05)',borderRadius:'50%',pointerEvents:'none',zIndex:0}}/>
              <div style={{content:'',position:'absolute',bottom:-50,right:200,width:140,height:140,background:'rgba(255,255,255,.04)',borderRadius:'50%',pointerEvents:'none',zIndex:0}}/>
              <div style={{width:42,height:42,borderRadius:12,flexShrink:0,background:'rgba(255,255,255,.15)',backdropFilter:'blur(6px)',display:'flex',alignItems:'center',justifyContent:'center',position:'relative',zIndex:1}}>
                <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
                  <rect x="4" y="8" width="16" height="12" rx="3" fill="rgba(255,255,255,.25)"/>
                  <rect x="8" y="4" width="8" height="5" rx="2" fill="rgba(255,255,255,.3)"/>
                  <circle cx="9" cy="14" r="1.4" fill="white"/><circle cx="15" cy="14" r="1.4" fill="white"/>
                  <path d="M10 17.5h4" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="4" y1="12" x2="1.5" y2="12" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="20" y1="12" x2="22.5" y2="12" stroke="rgba(255,255,255,.7)" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <div style={{flex:1,minWidth:0,position:'relative',zIndex:1}}>
                <div style={{fontSize:'14.5px',fontWeight:800,color:'#fff',marginBottom:3}}>Get more out of BoutiqueAI</div>
                <div style={{fontSize:12,color:'rgba(255,255,255,.72)',lineHeight:1.4}}>Upgrade to Pro and unlock unlimited agents, more credits, and advanced features.</div>
              </div>
              <button className="upgrade-banner-btn" onClick={()=>navigate('/payments')} style={{display:'inline-flex',alignItems:'center',gap:7,padding:'10px 20px',borderRadius:10,background:'rgba(255,255,255,.18)',border:'1px solid rgba(255,255,255,.3)',color:'#fff',fontSize:13,fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',flexShrink:0,position:'relative',zIndex:1,backdropFilter:'blur(8px)'}}>
                Upgrade Now ✨
              </button>
              {/* Robot SVG — hidden on mobile via .upgrade-banner-robot */}
              <div className="upgrade-banner-robot" style={{flexShrink:0,position:'relative',zIndex:1}}>
                <svg width="82" height="82" viewBox="0 0 82 82" fill="none">
                  <line x1="41" y1="10" x2="41" y2="3" stroke="rgba(255,255,255,.65)" strokeWidth="2.5" strokeLinecap="round"/>
                  <circle cx="41" cy="2" r="3" fill="rgba(255,255,255,.85)"/>
                  <rect x="17" y="10" width="48" height="34" rx="10" fill="rgba(255,255,255,.2)" stroke="rgba(255,255,255,.3)" strokeWidth="1"/>
                  <rect x="23" y="20" width="14" height="11" rx="4" fill="rgba(255,255,255,.95)"/>
                  <rect x="45" y="20" width="14" height="11" rx="4" fill="rgba(255,255,255,.95)"/>
                  <circle cx="30" cy="25" r="3.5" fill="#7c3aed"/>
                  <circle cx="52" cy="25" r="3.5" fill="#7c3aed"/>
                  <circle cx="31.5" cy="23.5" r="1.2" fill="white" opacity=".8"/>
                  <circle cx="53.5" cy="23.5" r="1.2" fill="white" opacity=".8"/>
                  <rect x="27" y="36" width="28" height="5" rx="2.5" fill="rgba(255,255,255,.45)"/>
                  <rect x="30" y="37" width="5" height="3" rx="1" fill="rgba(255,255,255,.9)"/>
                  <rect x="38" y="37" width="5" height="3" rx="1" fill="rgba(255,255,255,.9)"/>
                  <rect x="46" y="37" width="5" height="3" rx="1" fill="rgba(255,255,255,.9)"/>
                  <rect x="36" y="43" width="10" height="7" rx="3" fill="rgba(255,255,255,.2)"/>
                  <rect x="11" y="49" width="60" height="28" rx="10" fill="rgba(255,255,255,.18)" stroke="rgba(255,255,255,.25)" strokeWidth="1"/>
                  <rect x="21" y="55" width="40" height="15" rx="5" fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.2)" strokeWidth="1"/>
                  <circle cx="32" cy="62" r="4.5" fill="rgba(255,255,255,.75)"/>
                  <circle cx="41" cy="62" r="4.5" fill="rgba(255,255,255,.45)"/>
                  <circle cx="50" cy="62" r="4.5" fill="rgba(255,255,255,.75)"/>
                  <rect x="1" y="50" width="9" height="22" rx="4.5" fill="rgba(255,255,255,.18)"/>
                  <rect x="72" y="50" width="9" height="22" rx="4.5" fill="rgba(255,255,255,.18)"/>
                  <circle cx="5.5" cy="75" r="4.5" fill="rgba(255,255,255,.22)"/>
                  <circle cx="76.5" cy="75" r="4.5" fill="rgba(255,255,255,.22)"/>
                  <rect x="22" y="77" width="13" height="5" rx="2.5" fill="rgba(255,255,255,.18)"/>
                  <rect x="47" y="77" width="13" height="5" rx="2.5" fill="rgba(255,255,255,.18)"/>
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
