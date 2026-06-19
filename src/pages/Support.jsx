import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LegalLayout from '../components/LegalLayout'
import { getToken, apiFetch } from '../utils/api'

const FAQS = [
  { q: 'How does virtual try-on work?', a: 'Your customer uploads their photo once, then selects product photos from your catalog. Our AI generates a realistic image of them wearing that outfit. The process typically takes 30–60 seconds depending on quality tier.' },
  { q: 'How long are generated images kept?', a: 'AI-generated try-on images are automatically and permanently deleted 12 hours after they are created. Your customers should save any looks they want to keep before that window closes. We cannot recover deleted images.' },
  { q: 'Is customer photo data safe?', a: 'Yes. Customer photos are stored securely on AWS S3 (Asia Pacific, Sydney) with private access controls. Photos are only shared with Google Gemini and Microsoft Azure OpenAI to generate try-on images. We never sell or share photos with anyone else.' },
  { q: 'How do I top up credits?', a: 'Go to Billing & Plans in your dashboard → Credits tab → choose a top-up pack and pay via Razorpay. Credits are added instantly after payment verification. Top-up packs never expire.' },
  { q: 'Can I have multiple boutiques (agents)?', a: 'Yes! Every plan including Free supports unlimited AI agents. Each agent is independent with its own catalog, URL, and customer data.' },
  { q: 'Can I use my own domain?', a: 'Yes — on Standard, Pro Store, and Business plans. Go to My Agents → Edit Agent → Custom Domain section, enter your domain, and add the CNAME record we provide to your DNS settings.' },
  { q: 'Why does the try-on look slightly different from the actual product?', a: 'Virtual try-on uses AI image generation for illustrative purposes. Colours, fit, and fabric texture may vary from the actual product. This is normal — advise your customers to verify details before purchasing.' },
  { q: 'Can customers try on multiple items at once?', a: 'Yes! Customers can add up to 3 product photos for a combo try-on. The AI will dress them in all items together as a complete outfit — great for saree + blouse + jewellery combinations.' },
  { q: 'What happens when credits run out?', a: 'Try-on generation pauses for your customers with a friendly message. Your agent, data, and settings are all preserved. You can top up from ₹1,999 anytime from your Billing & Plans page.' },
  { q: 'What is the refund policy?', a: 'All payments are non-refundable as per our Terms of Service. If you were charged incorrectly, contact us within 7 days of the charge with your Razorpay payment ID.' },
]

const CATS = [
  {id:'billing',label:'💳 Billing & Plans'},
  {id:'technical',label:'🔧 Technical Issue'},
  {id:'account',label:'👤 Account'},
  {id:'tryon',label:'👗 Try-On Quality'},
  {id:'feature',label:'💡 Feature Request'},
  {id:'other',label:'📋 Other'},
]

export default function Support() {
  const navigate = useNavigate()
  const isLoggedIn = !!getToken()
  const [cat, setCat] = useState('billing')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [openFaq, setOpenFaq] = useState(null)

  const submit = async () => {
    if (!subject.trim() || !message.trim()) return
    if (!isLoggedIn && !email.trim()) return
    setSending(true)
    try {
      if (isLoggedIn) {
        await apiFetch('/account/support', { method:'POST', body:JSON.stringify({ subject, message, category: cat }) })
      } else {
        const s = encodeURIComponent(`[${cat.toUpperCase()}] ${subject}`)
        const b = encodeURIComponent(`Category: ${cat}\n\nFrom: ${email}\n\nMessage:\n${message}`)
        window.open(`mailto:support@aasaitech.in?subject=${s}&body=${b}`)
        await new Promise(r => setTimeout(r, 600))
      }
      setSent(true); setSubject(''); setMessage(''); setEmail('')
    } catch {} finally { setSending(false) }
  }

  return (
    <LegalLayout title="Help & Support">
      <style>{`
        .sup-input{width:100%;padding:10px 14px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface-2);font-size:13.5px;color:var(--text);font-family:var(--font);outline:none;transition:all .2s;box-sizing:border-box}
        .sup-input:focus{border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px var(--accent-dim)}
        .sup-input::placeholder{color:var(--text-3)}
        .sup-textarea{width:100%;padding:12px 14px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface-2);font-size:13.5px;color:var(--text);font-family:var(--font);outline:none;transition:all .2s;box-sizing:border-box;resize:vertical;min-height:110px}
        .sup-textarea:focus{border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px var(--accent-dim)}
        .sup-textarea::placeholder{color:var(--text-3)}
        .sup-cat-btn{padding:9px 10px;border:1.5px solid var(--border);border-radius:10px;cursor:pointer;text-align:center;font-size:12px;font-weight:600;transition:.15s;background:var(--surface);font-family:var(--font);color:var(--text-2);width:100%}
        .sup-cat-btn:hover,.sup-cat-btn.sel{border-color:var(--accent);background:var(--accent-dim);color:var(--accent)}
        .faq-item-s{border:1px solid var(--border);border-radius:12px;overflow:hidden;margin-bottom:8px;background:var(--surface)}
        .faq-q{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;cursor:pointer;font-size:13.5px;font-weight:600;color:var(--text);gap:12px;background:none;border:none;width:100%;text-align:left;font-family:var(--font);transition:background .15s}
        .faq-q:hover{background:var(--surface-2)}
        .faq-a{padding:0 18px 14px;font-size:13px;color:var(--text-2);line-height:1.7}
        @media(max-width:600px){.sup-cats-grid{grid-template-columns:1fr 1fr!important}.sup-sla-grid{grid-template-columns:1fr!important}}
      `}</style>

      {/* Contact cards */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:32}} className="sup-contact-grid">
        <a href="mailto:support@aasaitech.in" style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:14,padding:'20px 18px',display:'flex',flexDirection:'column',gap:8,textDecoration:'none',transition:'box-shadow .2s',cursor:'pointer'}}>
          <div style={{width:40,height:40,borderRadius:11,background:'rgba(124,111,255,.12)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>✉️</div>
          <div style={{fontSize:14,fontWeight:800,color:'var(--text)'}}>Email Support</div>
          <div style={{fontSize:12.5,color:'var(--text-2)',lineHeight:1.5}}>Reply within 24 hours on business days.</div>
          <div style={{fontSize:12,fontWeight:700,color:'var(--accent)',marginTop:2}}>support@aasaitech.in →</div>
        </a>
        <a href="tel:+918939134777" style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:14,padding:'20px 18px',display:'flex',flexDirection:'column',gap:8,textDecoration:'none',cursor:'pointer'}}>
          <div style={{width:40,height:40,borderRadius:11,background:'rgba(37,211,102,.12)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>📞</div>
          <div style={{fontSize:14,fontWeight:800,color:'var(--text)'}}>Call Us</div>
          <div style={{fontSize:12.5,color:'var(--text-2)',lineHeight:1.5}}>Mon–Sat, 9 AM – 6 PM IST.</div>
          <div style={{fontSize:12,fontWeight:700,color:'#25D366',marginTop:2}}>+91 89391 34777 →</div>
        </a>
      </div>

      {/* Important notice */}
      <div style={{display:'flex',alignItems:'flex-start',gap:10,padding:'14px 16px',background:'var(--amber-dim)',border:'1px solid var(--amber-border)',borderRadius:12,marginBottom:32,fontSize:13,color:'var(--text-2)',lineHeight:1.6}}>
        <span style={{fontSize:16,flexShrink:0}}>⚠️</span>
        <span><strong style={{color:'var(--amber)'}}>Remember:</strong> AI-generated try-on images are automatically deleted <strong>12 hours after generation</strong>. Advise your customers to save looks they want to keep before they expire.</span>
      </div>

      {/* SLA cards */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:36}} className="sup-sla-grid">
        {[['⚡','Billing Issues','Priority reply within 4 hours'],['🔧','Technical Issues','Reply within 24 hours'],['💡','Feature Requests','Reviewed weekly, replied within 7 days']].map(([icon,title,desc])=>(
          <div key={title} style={{background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:12,padding:'14px 12px',textAlign:'center'}}>
            <div style={{fontSize:20,marginBottom:6}}>{icon}</div>
            <div style={{fontSize:12,fontWeight:700,color:'var(--text)',marginBottom:3}}>{title}</div>
            <div style={{fontSize:11,color:'var(--text-3)',lineHeight:1.5}}>{desc}</div>
          </div>
        ))}
      </div>

      {/* Contact form */}
      <div style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:16,padding:28,marginBottom:36}}>
        <div style={{fontSize:17,fontWeight:800,color:'var(--text)',marginBottom:4}}>Send a Support Request</div>
        <div style={{fontSize:13,color:'var(--text-3)',marginBottom:20}}>
          {isLoggedIn ? 'We reply to your registered email within 24 hours.' : 'Please include your email so we can reply to you.'}
        </div>

        {sent ? (
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:12,padding:'28px 0',textAlign:'center'}}>
            <div style={{fontSize:44}}>✅</div>
            <div style={{fontSize:16,fontWeight:800,color:'var(--text)'}}>Request Submitted!</div>
            <div style={{fontSize:13,color:'var(--text-2)'}}>We'll reply within 24 hours. Check your email for updates.</div>
            <button onClick={()=>setSent(false)} style={{marginTop:6,padding:'8px 20px',borderRadius:9,border:'1px solid var(--border)',background:'var(--surface-2)',fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'var(--font)',color:'var(--text-2)'}}>Submit Another</button>
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:16}}>
            <div>
              <div style={{fontSize:11.5,fontWeight:700,color:'var(--text-2)',marginBottom:8,textTransform:'uppercase',letterSpacing:'.06em'}}>Category</div>
              <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}} className="sup-cats-grid">
                {CATS.map(c=><button key={c.id} className={`sup-cat-btn${cat===c.id?' sel':''}`} onClick={()=>setCat(c.id)}>{c.label}</button>)}
              </div>
            </div>
            {!isLoggedIn && (
              <div>
                <div style={{fontSize:11.5,fontWeight:700,color:'var(--text-2)',marginBottom:6,textTransform:'uppercase',letterSpacing:'.06em'}}>Your Email <span style={{color:'var(--red)'}}>*</span></div>
                <input className="sup-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
              </div>
            )}
            <div>
              <div style={{fontSize:11.5,fontWeight:700,color:'var(--text-2)',marginBottom:6,textTransform:'uppercase',letterSpacing:'.06em'}}>Subject <span style={{color:'var(--red)'}}>*</span></div>
              <input className="sup-input" value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Brief description of your issue"/>
            </div>
            <div>
              <div style={{fontSize:11.5,fontWeight:700,color:'var(--text-2)',marginBottom:6,textTransform:'uppercase',letterSpacing:'.06em'}}>Message <span style={{color:'var(--red)'}}>*</span></div>
              <textarea className="sup-textarea" value={message} onChange={e=>setMessage(e.target.value)} placeholder="Describe your issue — include any error messages, Razorpay payment IDs, or agent names to help us assist you faster."/>
            </div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10}}>
              <span style={{fontSize:12,color:'var(--text-3)'}}>📧 Replies sent to your registered email</span>
              <button disabled={sending||!subject.trim()||!message.trim()||(!isLoggedIn&&!email.trim())} onClick={submit}
                style={{padding:'11px 24px',borderRadius:10,background:'linear-gradient(135deg,var(--accent),var(--accent-3))',color:'#fff',fontSize:13.5,fontWeight:700,border:'none',cursor:'pointer',fontFamily:'var(--font)',boxShadow:'0 4px 14px rgba(124,111,255,.3)',opacity:(sending||!subject.trim()||!message.trim())?'.6':'1'}}>
                {sending ? 'Submitting…' : 'Submit Request →'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FAQ */}
      <h2 style={{fontSize:20,fontWeight:800,letterSpacing:'-.03em',marginBottom:14,color:'var(--text)'}}>Frequently Asked Questions</h2>
      <div style={{marginBottom:36}}>
        {FAQS.map((item,i)=>(
          <div key={i} className="faq-item-s">
            <button className="faq-q" onClick={()=>setOpenFaq(openFaq===i?null:i)}>
              <span>{item.q}</span>
              <span style={{fontSize:18,color:'var(--text-3)',flexShrink:0,transition:'transform .2s',transform:openFaq===i?'rotate(45deg)':'none',display:'block'}}>+</span>
            </button>
            {openFaq===i && <div className="faq-a">{item.a}</div>}
          </div>
        ))}
      </div>

      {/* Dashboard link for logged-in users */}
      {isLoggedIn && (
        <div style={{display:'flex',alignItems:'center',gap:14,padding:'18px 20px',background:'var(--accent-dim)',border:'1px solid rgba(124,111,255,.2)',borderRadius:14,marginBottom:32}}>
          <span style={{fontSize:20,flexShrink:0}}>⚙️</span>
          <div style={{flex:1}}>
            <div style={{fontSize:13.5,fontWeight:700,color:'var(--text)',marginBottom:2}}>Manage tickets in your dashboard</div>
            <div style={{fontSize:12.5,color:'var(--text-2)'}}>View your submitted tickets and their status from Account Settings → Support tab.</div>
          </div>
          <button onClick={()=>navigate('/account')} style={{padding:'8px 16px',borderRadius:9,background:'var(--accent)',color:'#fff',border:'none',fontSize:12.5,fontWeight:700,cursor:'pointer',fontFamily:'var(--font)',whiteSpace:'nowrap',flexShrink:0}}>View Tickets →</button>
        </div>
      )}

      {/* Company info */}
      <div style={{background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:12,padding:'16px 18px',fontSize:13.5,lineHeight:2,color:'var(--text-2)'}}>
        <div><strong style={{color:'var(--text)'}}>Aasai Tech Providers Private Limited</strong></div>
        <div>Devapandalam, Kallakurichi, Tamil Nadu, India — 606402</div>
        <div>📞 <a href="tel:+918939134777" style={{color:'var(--accent)',textDecoration:'none',fontWeight:600}}>+91 89391 34777</a></div>
        <div>✉️ <a href="mailto:support@aasaitech.in" style={{color:'var(--accent)',textDecoration:'none',fontWeight:600}}>support@aasaitech.in</a></div>
        <div>🌐 <a href="https://aasaitech.in" target="_blank" rel="noopener noreferrer" style={{color:'var(--accent)',textDecoration:'none',fontWeight:600}}>aasaitech.in</a></div>
      </div>

      <div style={{marginTop:28,fontSize:12,color:'var(--text-3)',textAlign:'center'}}>
        © 2026 Aasai Tech Providers Private Limited, Devapandalam, Kallakurichi, Tamil Nadu, India. All rights reserved.
      </div>
    </LegalLayout>
  )
}
