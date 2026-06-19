import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { API, getToken, setToken } from '../utils/api'

export default function Login() {
  const navigate = useNavigate()
  const [modalOpen, setModalOpen] = useState(false)
  const [stats, setStats] = useState({ boutiques: '—', tryons: '—' })
  const [plans, setPlans] = useState([])
  const [yearly, setYearly] = useState(false)
  const [plansLoading, setPlansLoading] = useState(true)
  const [dark, setDark] = useState(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : '')
    return () => document.documentElement.removeAttribute('data-theme')
  }, [dark])

  useEffect(() => {
    // Check for token in URL (OAuth callback)
    const params = new URLSearchParams(location.search)
    const t = params.get('token')
    if (t) { setToken(t); navigate('/'); return }
    if (params.get('error')) { /* show error */ }
    if (getToken()) { navigate('/'); return }

    // Load public stats
    fetch(API + '/public/stats').then(r => r.json()).then(d => {
      const s = d.data || d
      const fmt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K+' : String(n)
      setStats({ boutiques: fmt(s.total_agents || 0), tryons: fmt(s.total_tryons || 0) })
    }).catch(() => {})

    // Load plans
    fetch(API + '/payment/plans').then(r => r.json()).then(d => {
      const p = (d.data || d)?.plans || []
      if (p.length) setPlans(p)
    }).catch(() => {}).finally(() => setPlansLoading(false))
  }, [])

  const GOOGLE_AUTH_URL = API + '/auth/google?redirect_origin=' + encodeURIComponent(location.origin)
  const fmtInr = n => '₹' + n.toLocaleString('en-IN')

  const taglines = {
    free:'Explore BoutiqueAI with no commitment',standard:'Perfect for small boutiques & local shops',
    pro:'Built for active textile & jewelry stores',studio:'Designed for premium brands & high-volume stores',
  }

  return (
    <div style={{background:'var(--bg)',minHeight:'100vh',fontFamily:'var(--font)',color:'var(--text)',overflowX:'hidden'}}>
      <style>{`
        :root{--r:14px;--r-lg:20px;--r-xl:28px;}
        *,*::before,*::after{margin:0;padding:0;box-sizing:border-box}html{scroll-behavior:smooth}body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased;overflow-x:hidden}a{text-decoration:none;color:inherit}img{display:block;max-width:100%}
        body::before{content:'';position:fixed;top:-400px;left:-300px;width:900px;height:900px;background:radial-gradient(circle,rgba(var(--accent-rgb),.09) 0%,transparent 60%);pointer-events:none;z-index:0}
        body::after{content:'';position:fixed;bottom:-300px;right:-200px;width:700px;height:700px;background:radial-gradient(circle,rgba(45,212,160,.05) 0%,transparent 60%);pointer-events:none;z-index:0}
        .ln-nav{position:fixed;top:0;left:0;right:0;z-index:100;height:64px;padding:0 40px;display:flex;align-items:center;justify-content:space-between;background:rgba(242,243,249,.88);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-bottom:1px solid var(--border)}
        [data-theme="dark"] .ln-nav{background:rgba(7,8,15,.88)}
        .ln-logo{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:800;letter-spacing:-.03em}
        .ln-logo-mark{width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,var(--accent),var(--accent-3));display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:#fff;box-shadow:0 4px 14px var(--accent-glow)}
        .ln-logo-ai{color:var(--accent)}
        .btn-signin{display:flex;align-items:center;gap:8px;padding:9px 20px;background:var(--accent);color:#fff;border:none;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer;font-family:'Plus Jakarta Sans',sans-serif;transition:all .2s}
        .btn-signin:hover{background:var(--accent-2);transform:translateY(-1px);box-shadow:0 6px 20px var(--accent-glow)}
        .ln-hero{position:relative;z-index:1;padding:148px 40px 80px;text-align:center;max-width:860px;margin:0 auto}
        .hero-badge{display:inline-flex;align-items:center;gap:7px;padding:6px 16px;border-radius:20px;border:1px solid rgba(var(--accent-rgb),.3);background:rgba(var(--accent-rgb),.08);font-size:12.5px;color:var(--accent);font-weight:600;margin-bottom:28px;animation:fadeUp .6s ease both}
        @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        .hero-h1{font-size:clamp(36px,6.5vw,72px);font-weight:800;line-height:1.07;letter-spacing:-.04em;margin-bottom:22px;animation:fadeUp .6s .1s ease both}
        .hero-h1 .grad{background:linear-gradient(135deg,var(--accent) 0%,#a78bfa 50%,var(--green) 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
        .hero-sub{font-size:17px;color:var(--text-2);line-height:1.8;max-width:580px;margin:0 auto 36px;animation:fadeUp .6s .18s ease both}
        .hero-ctas{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;animation:fadeUp .6s .26s ease both}
        .btn-cta{display:inline-flex;align-items:center;gap:9px;padding:14px 28px;background:var(--accent);color:#fff;border:none;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;font-family:'Plus Jakarta Sans',sans-serif;transition:all .2s;text-decoration:none}
        .btn-cta:hover{background:var(--accent-2);transform:translateY(-2px);box-shadow:0 10px 32px var(--accent-glow)}
        .btn-outline{display:inline-flex;align-items:center;gap:9px;padding:14px 24px;border:1px solid var(--border-md);border-radius:12px;color:var(--text-2);font-size:15px;font-weight:500;cursor:pointer;transition:all .2s;font-family:'Plus Jakarta Sans',sans-serif;text-decoration:none}
        .btn-outline:hover{border-color:var(--text-2);color:var(--text)}
        .trust-strip{position:relative;z-index:1;display:flex;justify-content:center;gap:48px;padding:28px 40px;flex-wrap:wrap;border-top:1px solid var(--border);border-bottom:1px solid var(--border);background:linear-gradient(180deg,var(--surface) 0%,transparent 100%)}
        .stats-row-ln{position:relative;z-index:1;display:flex;justify-content:center;max-width:800px;margin:0 auto;border:1px solid var(--border);border-radius:28px;background:var(--surface);overflow:hidden}
        .stat-item-ln{flex:1;text-align:center;padding:28px 20px;border-right:1px solid var(--border)}
        .stat-item-ln:last-child{border-right:none}
        .stat-num-ln{font-size:36px;font-weight:800;letter-spacing:-.05em;background:linear-gradient(135deg,var(--accent),#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;line-height:1}
        .section{position:relative;z-index:1;padding:90px 40px;max-width:1100px;margin:0 auto}
        .eyebrow{font-size:11.5px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.12em;margin-bottom:12px}
        .section-title{font-size:clamp(28px,4.5vw,44px);font-weight:800;letter-spacing:-.035em;line-height:1.1;margin-bottom:16px}
        .section-sub{font-size:15px;color:var(--text-2);line-height:1.8;max-width:520px;margin-bottom:50px}
        .steps-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--border);border-radius:28px;overflow:hidden;border:1px solid var(--border)}
        .step-card{background:var(--surface);padding:36px 32px}
        .step-num{font-size:11px;font-weight:700;color:var(--accent);letter-spacing:.1em;text-transform:uppercase;margin-bottom:18px;display:flex;align-items:center;gap:8px}
        .step-num::after{content:'';flex:1;height:1px;background:rgba(var(--accent-rgb),.2)}
        .step-icon{font-size:36px;margin-bottom:16px}
        .step-title{font-size:18px;font-weight:800;margin-bottom:10px;letter-spacing:-.02em}
        .step-desc{font-size:14px;color:var(--text-2);line-height:1.75}
        .step-time{display:inline-flex;align-items:center;gap:5px;margin-top:14px;padding:4px 10px;border-radius:20px;background:var(--green-dim);border:1px solid var(--green-bdr);font-size:11px;font-weight:700;color:var(--green)}
        .who-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
        .who-card{background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:26px 24px;transition:all .2s}
        .who-card:hover{border-color:rgba(var(--accent-rgb),.3);transform:translateY(-2px);box-shadow:0 12px 40px rgba(0,0,0,.3)}
        .features-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
        .feat-card{background:var(--surface);border:1px solid var(--border);border-radius:20px;padding:24px;transition:all .2s}
        .feat-card:hover{border-color:rgba(var(--accent-rgb),.3);transform:translateY(-2px)}
        .plans-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;align-items:start}
        .plan-card{background:var(--surface);border:1.5px solid var(--border);border-radius:28px;padding:28px 26px;position:relative;transition:all .2s;display:flex;flex-direction:column}
        .plan-card:hover{box-shadow:0 16px 48px rgba(0,0,0,.3);transform:translateY(-2px)}
        .plan-card.popular{border-color:rgba(var(--accent-rgb),.45);background:linear-gradient(180deg,rgba(var(--accent-rgb),.07) 0%,var(--surface) 60%)}
        .faq-grid{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--border);border:1px solid var(--border);border-radius:28px;overflow:hidden}
        .faq-item{background:var(--surface);padding:28px 32px}
        .cta-card{background:linear-gradient(135deg,rgba(var(--accent-rgb),.10) 0%,rgba(45,212,160,.06) 100%);border:1px solid rgba(var(--accent-rgb),.2);border-radius:32px;padding:60px 40px;text-align:center}
        .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.7);backdrop-filter:blur(12px);z-index:999;display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .22s;pointer-events:none}
        .modal-overlay.open{opacity:1;pointer-events:all}
        .modal-box{background:var(--surface);border:1px solid var(--border-lg);border-radius:24px;padding:42px 38px;width:100%;max-width:400px;text-align:center;transform:translateY(16px) scale(.97);transition:transform .22s;box-shadow:0 24px 80px rgba(0,0,0,.18);position:relative}
        .modal-overlay.open .modal-box{transform:none}
        .btn-google{width:100%;padding:13px 20px;border:1px solid var(--border-md);border-radius:12px;background:var(--surface-2);color:var(--text);font-size:14.5px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:11px;transition:all .2s;font-family:'Plus Jakarta Sans',sans-serif;text-decoration:none}
        .btn-google:hover{background:var(--surface-3);border-color:var(--border-lg)}
        .toggle-pill{width:48px;height:26px;border-radius:13px;background:var(--border-md);position:relative;cursor:pointer;transition:background .2s;border:none;outline:none;flex-shrink:0}
        .toggle-pill.yearly{background:var(--accent)}
        .toggle-pill::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s;box-shadow:0 1px 4px rgba(0,0,0,.3)}
        .toggle-pill.yearly::after{left:25px}
        @media(max-width:900px){.steps-grid,.who-grid,.features-grid,.plans-grid,.faq-grid{grid-template-columns:1fr}.stats-row-ln{flex-direction:column;border-radius:20px}.stat-item-ln{border-right:none;border-bottom:1px solid var(--border)}.stat-item-ln:last-child{border-bottom:none}.trust-strip{gap:24px;padding:22px 20px}.section{padding:60px 20px}.ln-hero{padding:120px 20px 60px}}
        @media(max-width:600px){
          .hero-h1{font-size:34px}
          .hero-ctas{flex-direction:column;align-items:center}
          .section{padding:44px 16px;overflow-x:hidden}
          .ln-hero{padding:100px 16px 48px}
          .ln-nav{padding:0 16px}
          .trust-strip{padding:16px;gap:16px}
          .faq-item{padding:20px}
          .step-card{padding:24px 20px}
          .who-card{padding:20px}
          .cta-card{padding:36px 20px}
          .stats-row-ln{margin:0 16px}
          .section-title{font-size:26px}
          .feat-card{padding:16px 14px;overflow:hidden}
          .feat-card p,.feat-card div{word-break:break-word;overflow-wrap:break-word;max-width:100%}
          .who-card p{word-break:break-word;overflow-wrap:break-word}
          .step-desc{word-break:break-word;overflow-wrap:break-word}
        }
      `}</style>

      {/* Nav */}
      <nav className="ln-nav">
        <div className="ln-logo">
          <img src="/boutiqueailogo.png" alt="BoutiqueAI" style={{width:32,height:32,objectFit:'contain',flexShrink:0}}/>
          Boutique<span className="ln-logo-ai">AI</span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <button onClick={() => setDark(d => !d)} style={{width:36,height:36,borderRadius:10,border:'1px solid var(--border-md)',background:'var(--surface-2)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:16,transition:'all .2s'}} title="Toggle theme">
            {dark ? '☀️' : '🌙'}
          </button>
          <button className="btn-signin" onClick={() => setModalOpen(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#fff" opacity=".9"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#fff" opacity=".8"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#fff" opacity=".7"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#fff" opacity=".6"/></svg>
            Sign in free
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="ln-hero">
        <div className="hero-badge">✨ Virtual Try-On — Built for Indian Boutiques</div>
        <h1 className="hero-h1">Your boutique's<br/><span className="grad">AI dressing room</span><br/>live in 2 minutes</h1>
        <p className="hero-sub">Your customers upload a selfie, pick an outfit from your catalog, and instantly see how it looks on <em>them</em>. No app download. No code. Just a link you share on WhatsApp or Instagram.</p>
        <div className="hero-ctas">
          <button className="btn-cta" onClick={() => setModalOpen(true)}>
            Start Free — No Card Needed
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <a className="btn-outline" href="#how-it-works">See how it works →</a>
        </div>
        <p style={{marginTop:18,fontSize:'12.5px',color:'var(--text-3)',animation:'fadeUp .6s .34s ease both'}}>
          <span style={{color:'var(--green)',fontWeight:600}}>50 free credits</span> on signup &nbsp;·&nbsp; Setup in under 2 minutes &nbsp;·&nbsp; Share on WhatsApp instantly
        </p>
      </section>

      {/* Trust strip */}
      <div className="trust-strip">
        {[['🚀','2 min','average setup time'],['📱','No app','for your customers'],['🇮🇳','Built for','Indian boutiques'],['🔗','Share on','WhatsApp & Instagram'],['💳','No credit card','to start']].map(([icon,b,t],i) => (
          <div key={i} style={{display:'flex',alignItems:'center',gap:8}}>
            <span style={{fontSize:18}}>{icon}</span>
            <span style={{fontSize:13,color:'var(--text-2)',fontWeight:500}}><strong style={{color:'var(--text)',fontWeight:700}}>{b}</strong> {t}</span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div style={{position:'relative',zIndex:1,padding:'50px 40px',maxWidth:800,margin:'0 auto'}}>
        <div className="stats-row-ln">
          <div className="stat-item-ln"><div className="stat-num-ln">{stats.boutiques}</div><div style={{fontSize:'12.5px',color:'var(--text-3)',fontWeight:500,marginTop:6}}>Boutiques live</div></div>
          <div className="stat-item-ln"><div className="stat-num-ln">{stats.tryons}</div><div style={{fontSize:'12.5px',color:'var(--text-3)',fontWeight:500,marginTop:6}}>Try-ons generated</div></div>
          <div className="stat-item-ln"><div className="stat-num-ln">3×</div><div style={{fontSize:'12.5px',color:'var(--text-3)',fontWeight:500,marginTop:6}}>Avg. conversion boost</div></div>
          <div className="stat-item-ln"><div className="stat-num-ln">99.9%</div><div style={{fontSize:'12.5px',color:'var(--text-3)',fontWeight:500,marginTop:6}}>Uptime</div></div>
        </div>
      </div>

      {/* How it works */}
      <section className="section" id="how-it-works">
        <div style={{textAlign:'center',marginBottom:50}}>
          <div className="eyebrow">How it works</div>
          <h2 className="section-title">From zero to live<br/>in three steps</h2>
          <p className="section-sub" style={{margin:'0 auto 50px'}}>No developers. No app store. No waiting. Just you, a link, and happy customers.</p>
        </div>
        <div className="steps-grid">
          {[['Step 01','🛍️','Create your agent','Sign in with Google. Enter your boutique name, pick your brand color, and write a welcome message. Your AI stylist is born — with your name, your look.','⚡ ~45 seconds'],
            ['Step 02','📸','Upload your catalog','Drop in photos of your sarees, dresses, jewellery, or footwear. The AI instantly knows your inventory. Add products anytime — changes go live immediately.','⚡ ~1 minute'],
            ['Step 03','🔗','Share your link','Copy your unique link and paste it into your WhatsApp broadcast, Instagram bio, or website. Customers tap, upload a selfie, and try on your collection instantly.','⚡ Done. You\'re live.']
          ].map(([num,icon,title,desc,time]) => (
            <div key={num} className="step-card">
              <div className="step-num">{num}</div>
              <div className="step-icon">{icon}</div>
              <div className="step-title">{title}</div>
              <p className="step-desc">{desc}</p>
              <div className="step-time">{time}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Who it's for */}
      <section className="section">
        <div style={{textAlign:'center',marginBottom:36}}>
          <div className="eyebrow">Who it's for</div>
          <h2 className="section-title">Built for every kind<br/>of boutique owner</h2>
        </div>
        <div className="who-grid">
          {[['🥻','Saree & Silk Stores','Let customers see how your Kanjivarams, Banarasis, and designer blouses look on them before they visit. Close more sales over WhatsApp.'],
            ['👗','Western & Fusion Wear','Dresses, co-ords, tops — let shoppers try on your full western collection virtually. Great for Instagram boutiques that sell nationwide.'],
            ['💍','Jewellery & Accessories','Show how necklaces, earrings, and bangles look with an outfit. Our AI renders jewellery detail so customers can buy with confidence.'],
            ['👶','Kids Clothing','Parents love seeing how frocks and ethnic wear look before they order. Reduce return rates and increase repeat purchases.'],
            ['👠','Footwear Shops','Customers pick an outfit in your catalog and immediately see matching footwear on themselves. Cross-sell without even trying.'],
            ['🏪','Multi-Brand Boutiques','Mix sarees, western, and jewellery in one catalog. Customers can try combo outfits — three products, one generated look, one sale.'],
          ].map(([e,t,d]) => (
            <div key={t} className="who-card">
              <div style={{fontSize:32,marginBottom:14}}>{e}</div>
              <div style={{fontSize:15,fontWeight:700,marginBottom:8}}>{t}</div>
              <p style={{fontSize:'13.5px',color:'var(--text-2)',lineHeight:1.7}}>{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="section">
        <div style={{textAlign:'center',marginBottom:36}}>
          <div className="eyebrow">Features</div>
          <h2 className="section-title">Everything you need,<br/>nothing you don't</h2>
          <p className="section-sub" style={{margin:'0 auto 50px'}}>Every feature is designed for boutique owners who want results, not complexity.</p>
        </div>
        <div className="features-grid">
          {[['🤖','Your own branded AI agent','Custom name, logo, and colors. Customers talk to your boutique\'s stylist — not a generic bot.'],
            ['🪭','Photorealistic try-ons','Powered by the latest AI. Fabric drapes naturally. Colors are accurate. Faces stay the same.'],
            ['🌐','Your own URL instantly','your-store.boutiquesaas.aasaitech.in — ready the moment you create your agent.'],
            ['👗','Combo try-ons','Customers can try on 3 products together — saree + blouse + jewellery — in one shot.'],
            ['💬','AI chat stylist built in','Between try-ons, the AI answers questions about size, availability, and color matching.'],
            ['📊','Real-time analytics','See which products get tried most, sessions per day, and which items convert.'],
            ['🔒','Per-customer rate limits','Set how many try-ons each customer gets per day or week. Prevents credit abuse.'],
            ['🏷️','Watermarked downloads','Your logo is added automatically when customers download their try-on photo.'],
            ['⚡','Credit-based, pay as you grow','Standard=1cr, Balanced=2cr, Premium=3cr. Start free, top up when you need more.'],
          ].map(([icon,title,desc])=>(
            <div key={title} className="feat-card" style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:20,padding:24,transition:'all .2s'}}>
              <div style={{width:44,height:44,borderRadius:12,background:'rgba(var(--accent-rgb),.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,marginBottom:14}}>{icon}</div>
              <div style={{fontSize:'14.5px',fontWeight:700,marginBottom:7}}>{title}</div>
              <p style={{fontSize:'13.5px',color:'var(--text-2)',lineHeight:1.65}}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="section" id="pricing" style={{textAlign:'center'}}>
        <div className="eyebrow">Pricing</div>
        <h2 className="section-title">Start free. Scale when you're ready.</h2>
        <p className="section-sub" style={{margin:'0 auto 36px'}}>No credit card needed. No hidden fees. Cancel anytime.</p>
        <div style={{display:'flex',alignItems:'center',gap:12,justifyContent:'center',marginBottom:36}}>
          <span style={{fontSize:'13.5px',fontWeight:600,color:yearly?'var(--text-3)':'var(--text)'}}>Monthly</span>
          <button className={`toggle-pill${yearly?' yearly':''}`} onClick={() => setYearly(y=>!y)} />
          <span style={{fontSize:'13.5px',fontWeight:600,color:yearly?'var(--text)':'var(--text-3)'}}>Yearly</span>
          {yearly && <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'3px 9px',borderRadius:20,background:'var(--green-dim)',border:'1px solid var(--green-bdr)',fontSize:'10.5px',fontWeight:700,color:'var(--green)'}}>🎉 Save up to ₹29,999</span>}
        </div>
        {plansLoading ? (
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:16}}>
            {[0,1,2].map(i => <div key={i} style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:28,padding:'28px 26px',opacity:1-i*.2}}><div style={{height:16,borderRadius:6,marginBottom:12,background:'rgba(255,255,255,.05)'}}></div><div style={{height:42,borderRadius:6,margin:'16px 0 8px',background:'rgba(255,255,255,.04)'}}></div></div>)}
          </div>
        ) : plans.length > 0 ? (
          <div className="plans-grid">
            {plans.map(p => {
              const billing = yearly ? 'yearly' : 'monthly'
              const price = (p.price_inr || {})[billing] || 0
              const isFree = price === 0 && !p.contact
              const credits = yearly ? (p.limits?.credits_included_yearly || 0) : (p.limits?.credits_included || 0)
              return (
                <div key={p.id} className={`plan-card${p.popular?' popular':''}`}>
                  {p.popular && <div style={{position:'absolute',top:-12,left:'50%',transform:'translateX(-50%)',background:'var(--accent)',color:'#fff',fontSize:'10.5px',fontWeight:700,padding:'3px 14px',borderRadius:20,textTransform:'uppercase',letterSpacing:'.07em',whiteSpace:'nowrap'}}>Most Popular</div>}
                  <div style={{fontSize:15,fontWeight:800,marginBottom:6}}>{p.name}</div>
                  <div style={{fontSize:'12.5px',color:'var(--text-3)',marginBottom:18,lineHeight:1.5}}>{taglines[p.id] || ''}</div>
                  {isFree ? <div style={{fontSize:36,fontWeight:800,color:'var(--green)',lineHeight:1,marginBottom:4}}>Free</div>
                    : p.contact ? <div style={{fontSize:22,fontWeight:800,color:'var(--text-2)',marginBottom:4}}>Custom</div>
                    : <div style={{marginBottom:4}}><span style={{fontSize:42,fontWeight:800,letterSpacing:'-.05em',lineHeight:1}}>{fmtInr(price)}</span><span style={{fontSize:13,color:'var(--text-2)'}}>/{yearly?'yr':'mo'}</span></div>}
                  <div style={{fontSize:12,color:'var(--text-3)',marginBottom:22,minHeight:16}}>{isFree?'50 credits, first month only':p.contact?'Pricing based on volume':`Billed ${yearly?'annually':'monthly'}`}</div>
                  {credits > 0 && <div style={{display:'inline-flex',alignItems:'center',gap:5,padding:'4px 10px',borderRadius:20,marginBottom:18,fontSize:'11.5px',fontWeight:700,background:isFree?'var(--green-dim)':'rgba(var(--accent-rgb),.1)',border:`1px solid ${isFree?'var(--green-bdr)':'rgba(var(--accent-rgb),.25)'}`,color:isFree?'var(--green)':'var(--accent)'}}>⚡ {credits.toLocaleString('en-IN')} credits{isFree?'':yearly?' upfront':' / month'}</div>}
                  <div style={{height:1,background:'var(--border)',marginBottom:20}}></div>
                  <div style={{display:'flex',flexDirection:'column',gap:10,flex:1}}>
                    {(p.features||[]).map((f,fi) => <div key={fi} style={{display:'flex',alignItems:'flex-start',gap:9,fontSize:13}}><span style={{color:'var(--green)',flexShrink:0}}>✓</span><span style={{color:'var(--text-2)',lineHeight:1.45}}>{f.text}</span></div>)}
                  </div>
                  <button onClick={() => setModalOpen(true)} style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',padding:12,borderRadius:10,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'var(--font)',transition:'all .2s',marginTop:20,background:p.popular?'var(--accent)':'transparent',color:p.popular?'#fff':'var(--text-2)',border:p.popular?'none':'1.5px solid var(--border-md)'}}>
                    {p.cta || 'Get Started'}
                  </button>
                </div>
              )
            })}
          </div>
        ) : null}
      </section>

      {/* FAQ */}
      <section className="section" id="faq">
        <div style={{textAlign:'center',marginBottom:40}}>
          <div className="eyebrow">FAQ</div>
          <h2 className="section-title">Straight answers</h2>
        </div>
        <div className="faq-grid">
          {[['📱','Do my customers need to download an app?','No. They just tap your link — it opens in any browser on their phone or laptop. No download, no login required for them.'],
            ['⚡','How fast are the try-on images?','Typically 6–12 seconds depending on the quality tier. Low quality is fastest. High quality takes slightly longer but shows stunning fabric detail.'],
            ['💳','What happens when I run out of credits?','Your customers will see a friendly message that try-ons are temporarily unavailable. You can top up from ₹500 anytime from your dashboard.'],
            ['🛍️','Can I manage multiple boutiques?','Yes. Every plan — including Free — supports unlimited AI agents. Each agent is a separate boutique with its own catalog, URL, and chat history.'],
            ['🔗','Can I use my own domain name?','Yes, on Standard, Pro Store, and Studio Premium plans you can connect a custom domain. We will walk you through the one-step DNS setup.'],
            ['⏰','When do my credits expire?','Plan credits refresh every billing period. Credits bought separately as top-up packs from your dashboard never expire and carry over indefinitely.'],
            ['🔒','Are customer photos stored safely?','Yes. All images are stored in encrypted AWS S3 buckets. Customers can delete their base photo anytime. We never share or use images for training.'],
            ['🆙','Can I upgrade or cancel anytime?','Absolutely. Upgrade from Free to any paid plan directly from your Billing page. For downgrades or cancellations, contact us right away.'],
          ].map(([icon,q,a]) => (
            <div key={q} className="faq-item">
              <div style={{fontSize:'14.5px',fontWeight:700,marginBottom:10,display:'flex',alignItems:'flex-start',gap:10}}><span style={{fontSize:18,flexShrink:0}}>{icon}</span>{q}</div>
              <p style={{fontSize:'13.5px',color:'var(--text-2)',lineHeight:1.75,paddingLeft:28}}>{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{position:'relative',zIndex:1,padding:'80px 40px',maxWidth:760,margin:'0 auto'}}>
        <div className="cta-card">
          <div style={{fontSize:48,marginBottom:16}}>🚀</div>
          <h2 style={{fontSize:'clamp(26px,4vw,38px)',fontWeight:800,letterSpacing:'-.03em',marginBottom:14}}>Your boutique's AI dressing room is two minutes away</h2>
          <p style={{fontSize:15,color:'var(--text-2)',lineHeight:1.75,marginBottom:32}}>Join boutique owners across India who are closing more sales, reducing returns, and delighting customers with virtual try-ons — all without a single line of code.</p>
          <button className="btn-cta" onClick={() => setModalOpen(true)} style={{margin:'0 auto'}}>
            Get Started Free — 50 Credits Included
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <p style={{fontSize:12,color:'var(--text-3)',marginTop:14}}>No credit card. Takes 2 minutes. Cancel anytime.</p>
        </div>
      </section>

      {/* Footer */}
      <footer style={{position:'relative',zIndex:1,padding:'28px 40px',borderTop:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12,fontSize:'12.5px',color:'var(--text-3)'}}>
        <div style={{display:'flex',alignItems:'center',gap:8,fontWeight:700,color:'var(--text-2)'}}>
          <img src="/boutiqueailogo.png" alt="BoutiqueAI" style={{height:22,width:22,objectFit:'contain'}}/>
          BoutiqueAI
        </div>
        <span>© 2025 BoutiqueAI · Powered by{' '}
          <a href="https://aasaitech.in" target="_blank" rel="noopener noreferrer"
            style={{color:'var(--accent)',fontWeight:600,display:'inline-flex',alignItems:'center',gap:4,verticalAlign:'middle',textDecoration:'none'}}>
            <img src="/aasaitech-logo.png" alt="Aasai Tech" style={{height:13,width:'auto',opacity:.85}}/>
            Aasai Tech
          </a>, Chennai
        </span>
        <div style={{display:'flex',gap:16}}>
          <span onClick={()=>navigate('/privacy')} style={{cursor:'pointer',color:'var(--text-3)'}}>Privacy</span>
          <span onClick={()=>navigate('/terms')} style={{cursor:'pointer',color:'var(--text-3)'}}>Terms</span>
          <span onClick={()=>navigate('/support')} style={{cursor:'pointer',color:'var(--accent)',fontWeight:600}}>Support</span>
        </div>
      </footer>

      {/* Sign-in Modal */}
      <div className={`modal-overlay${modalOpen?' open':''}`} onClick={e => e.target === e.currentTarget && setModalOpen(false)}>
        <div className="modal-box">
          <button style={{position:'absolute',top:14,right:14,background:'none',border:'none',color:'var(--text-3)',cursor:'pointer',fontSize:18,lineHeight:1,padding:4,transition:'color .15s'}} onClick={() => setModalOpen(false)}>✕</button>
          <div style={{width:64,height:64,margin:'0 auto 18px',display:'flex',alignItems:'center',justifyContent:'center'}}>
            <img src="/boutiqueailogo.png" alt="BoutiqueAI" style={{width:64,height:64,objectFit:'contain'}}/>
          </div>
          <div style={{fontSize:21,fontWeight:800,letterSpacing:'-.03em',marginBottom:8}}>Welcome to BoutiqueAI</div>
          <p style={{fontSize:'13.5px',color:'var(--text-2)',lineHeight:1.65,marginBottom:28}}>Sign in to create your AI try-on agent and start showcasing your boutique collection — free, in under 2 minutes.</p>
          <a className="btn-google" href={GOOGLE_AUTH_URL}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Continue with Google
          </a>
          <p style={{fontSize:11,color:'var(--text-3)',marginTop:16,lineHeight:1.6}}>By continuing you agree to our <a href="#" style={{color:'var(--text-2)'}}>Terms of Service</a> and <a href="#" style={{color:'var(--text-2)'}}>Privacy Policy</a></p>
        </div>
      </div>
    </div>
  )
}
