import { useNavigate } from 'react-router-dom'
import { getToken } from '../utils/api'

export default function LegalLayout({ title, children }) {
  const navigate = useNavigate()
  const isLoggedIn = !!getToken()

  return (
    <div style={{minHeight:'100vh',background:'var(--bg)',color:'var(--text)',fontFamily:'var(--font)'}}>
      {/* Nav */}
      <nav style={{position:'sticky',top:0,zIndex:100,height:60,background:'var(--surface)',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 32px',backdropFilter:'blur(12px)'}}>
        <div onClick={()=>navigate('/login')} style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer',textDecoration:'none'}}>
          <img src="/boutiqueailogo.png" alt="BoutiqueAI" style={{width:28,height:28,objectFit:'contain'}}/>
          <span style={{fontSize:17,fontWeight:800,letterSpacing:'-.03em'}}>Boutique<span style={{color:'var(--accent)'}}>AI</span></span>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          {isLoggedIn
            ? <button onClick={()=>navigate('/')} style={{padding:'8px 18px',borderRadius:9,background:'var(--accent)',color:'#fff',border:'none',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'var(--font)'}}>Go to Dashboard</button>
            : <button onClick={()=>navigate('/login')} style={{padding:'8px 18px',borderRadius:9,background:'var(--accent)',color:'#fff',border:'none',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'var(--font)'}}>Sign in free</button>
          }
        </div>
      </nav>

      {/* Hero strip */}
      <div style={{background:'linear-gradient(135deg,var(--accent-dim) 0%,var(--surface) 100%)',borderBottom:'1px solid var(--border)',padding:'40px 32px 36px'}}>
        <div style={{maxWidth:780,margin:'0 auto'}}>
          <div style={{fontSize:11,fontWeight:700,color:'var(--accent)',textTransform:'uppercase',letterSpacing:'.12em',marginBottom:10}}>Legal</div>
          <h1 style={{fontSize:'clamp(26px,4vw,38px)',fontWeight:800,letterSpacing:'-.04em',lineHeight:1.15,marginBottom:10}}>{title}</h1>
          <p style={{fontSize:13,color:'var(--text-3)'}}>BoutiqueAI · Aasai Tech · support@boutiquesaas.aasaitech.in</p>
        </div>
      </div>

      {/* Content */}
      <div style={{maxWidth:780,margin:'0 auto',padding:'44px 32px 80px'}}>
        {children}
      </div>

      {/* Footer */}
      <footer style={{borderTop:'1px solid var(--border)',padding:'24px 32px',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12,fontSize:12.5,color:'var(--text-3)'}}>
        <div style={{display:'flex',alignItems:'center',gap:8,fontWeight:700,color:'var(--text-2)'}}>
          <img src="/boutiqueailogo.png" alt="BoutiqueAI" style={{height:20,width:20,objectFit:'contain'}}/>
          BoutiqueAI
        </div>
        <span>© 2025 BoutiqueAI · Powered by{' '}
          <a href="https://aasaitech.in" target="_blank" rel="noopener noreferrer" style={{color:'var(--accent)',fontWeight:600,display:'inline-flex',alignItems:'center',gap:4,verticalAlign:'middle',textDecoration:'none'}}>
            <img src="/aasaitech-logo.png" alt="Aasai Tech" style={{height:12,width:'auto'}}/>
            Aasai Tech
          </a>, Chennai
        </span>
        <div style={{display:'flex',gap:16}}>
          <span onClick={()=>navigate('/privacy')} style={{cursor:'pointer',color:'var(--text-3)'}}>Privacy</span>
          <span onClick={()=>navigate('/terms')} style={{cursor:'pointer',color:'var(--text-3)'}}>Terms</span>
          <span onClick={()=>navigate('/support')} style={{cursor:'pointer',color:'var(--accent)',fontWeight:600}}>Support</span>
        </div>
      </footer>
    </div>
  )
}
