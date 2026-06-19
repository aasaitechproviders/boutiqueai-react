import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Layout from '../components/Layout'

const SUPPORT_CATS = [
  {id:'billing',label:'💳 Billing'},
  {id:'technical',label:'🔧 Technical'},
  {id:'account',label:'👤 Account'},
  {id:'tryon',label:'👗 Try-Ons'},
  {id:'feature',label:'💡 Feature'},
  {id:'other',label:'📋 Other'},
]

const INDIAN_STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh','Puducherry','Chandigarh','Lakshadweep','Andaman & Nicobar']

export default function Account() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('profile')
  const [account, setAccount] = useState(null)
  const [profile, setProfile] = useState({name:'',phone:''})
  const [gst, setGst] = useState({gstin:'',business_name:'',address:'',state:''})
  const [tickets, setTickets] = useState([])
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingGst, setSavingGst] = useState(false)
  const [supCat, setSupCat] = useState('billing')
  const [supSubject, setSupSubject] = useState('')
  const [supMessage, setSupMessage] = useState('')
  const [submittingSupport, setSubmittingSupport] = useState(false)
  const [payHistory, setPayHistory] = useState([])
  const [creditHistory, setCreditHistory] = useState([])
  const [invoice, setInvoice] = useState(null)   // null | 'loading' | 'error' | data
  const [invoiceError, setInvoiceError] = useState('')

  useEffect(() => {
    apiFetch('/account').then(d=>{
      const u=d.user||d
      setAccount(u)
      setProfile({name:u.name||'',phone:u.phone||''})
      setGst({gstin:u.gst_details?.gstin||'',business_name:u.gst_details?.business_name||'',address:u.gst_details?.address||'',state:u.gst_details?.state||''})
    }).catch(()=>{})
    apiFetch('/account/support').then(d=>setTickets(d.tickets||d||[])).catch(()=>{})
  },[])


  useEffect(()=>{
    if(activeTab==='billing'){
      Promise.all([
        apiFetch('/payment/history').catch(()=>null),
        apiFetch('/credits/balance').catch(()=>null),
      ]).then(([histRes, balRes])=>{
        setPayHistory(histRes?.payments||[])
        setCreditHistory(balRes?.transactions||[])
        if(balRes?.credits!=null) setAccount(prev=>prev?{...prev,credits:balRes.credits}:prev)
      })
    }
  },[activeTab])

  const saveProfile = async() => {
    setSavingProfile(true)
    try {
      await apiFetch('/account/profile',{method:'PUT',body:JSON.stringify({name:profile.name,phone:profile.phone})})
      toast('Profile saved successfully','success')
    } catch(e) { toast(e.message,'error') } finally { setSavingProfile(false) }
  }

  const saveGst = async() => {
    setSavingGst(true)
    try{await apiFetch('/account/gst',{method:'PUT',body:JSON.stringify({gstin:gst.gstin,business_name:gst.business_name,address:gst.address,state:gst.state})});toast('GST details saved','success')}
    catch(e){toast(e.message,'error')}finally{setSavingGst(false)}
  }

  const submitSupport = async() => {
    if(!supSubject.trim())return toast('Please enter a subject','error')
    if(!supMessage.trim())return toast('Please describe your issue','error')
    setSubmittingSupport(true)
    try{const r=await apiFetch('/account/support',{method:'POST',body:JSON.stringify({subject:supSubject,message:supMessage,category:supCat})});toast(r.message||'Support request submitted!','success',5000);setSupSubject('');setSupMessage('');const d=await apiFetch('/account/support');setTickets(d.tickets||d||[])}
    catch(e){toast(e.message,'error')}finally{setSubmittingSupport(false)}
  }

  const fmtDate = iso => { if(!iso) return '—'; try{return new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}catch{return iso} }

  // Tab config — NO custom domain (per-agent, lives in My Agents), NO API access
  const tabNav = [
    {id:'profile', emoji:'👤', label:'Profile'},
    {id:'gst',     emoji:'📄', label:'GST Details'},
    {id:'billing', emoji:'💳', label:'Billing'},
    {id:'support', emoji:'🎧', label:'Support'},
    null,
    {id:'security',emoji:'🔒', label:'Security'},
  ]

  const openInvoice = async (id, type) => {
    setInvoice('loading')
    setInvoiceError('')
    try {
      const ep = type === 'credit' ? '/credits/invoice/' : '/payment/invoice/'
      const data = await apiFetch(ep + id)
      if (data.error || !data.invoice_number) {
        setInvoiceError(data.error || 'Could not load invoice.')
        setInvoice('error')
        return
      }
      setInvoice(data)
    } catch {
      setInvoiceError('Failed to load invoice. Please try again.')
      setInvoice('error')
    }
  }

  const closeInvoice = () => { setInvoice(null); setInvoiceError('') }

  const printInvoice = () => {
    if (!invoice || invoice === 'loading' || invoice === 'error') return
    const area = document.getElementById('acc-invoice-print-area')
    if (area) { area.innerHTML = renderInvoiceHtml(invoice); area.style.display = 'block' }
    window.print()
    setTimeout(() => { if (area) area.style.display = 'none' }, 1000)
  }

  const renderInvoiceHtml = (d) => {
    const isCredit  = d.type === 'credit_purchase'
    const planLabel = d.plan_label || d.label || (d.plan ? d.plan.charAt(0).toUpperCase()+d.plan.slice(1)+' Plan' : '—')
    const billing   = d.billing ? d.billing.charAt(0).toUpperCase()+d.billing.slice(1)+' subscription' : ''
    const hasGst    = d.gst_rate > 0 && d.gst_amount > 0
    const ri        = n => '₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:0})
    const fd        = iso => iso ? new Date(iso).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'}) : '—'
    const buyerGst  = d.customer?.gstin ? `<div class="inv-gstin">GSTIN: ${d.customer.gstin}</div>` : ''
    const sellerGst = d.seller?.gstin   ? `<div class="inv-gstin">GSTIN: ${d.seller.gstin}</div>`   : ''
    return `
      <div class="inv-header">
        <div>
          <div class="inv-brand">Boutique<span>AI</span></div>
          <div style="font-size:11.5px;color:var(--text-3);margin-top:3px">${d.seller?.address||''}</div>
          <div style="font-size:11.5px;color:var(--text-3)">${d.seller?.email||''}</div>
          ${sellerGst}
        </div>
        <div class="inv-meta">
          <div class="inv-meta-tag">Tax Invoice</div>
          <div class="inv-meta-num">${d.invoice_number}</div>
          <div class="inv-meta-date">${fd(d.invoice_date)}</div>
          <div style="margin-top:7px"><span class="inv-paid-badge">Paid</span></div>
        </div>
      </div>
      <div class="inv-divider"></div>
      <div class="inv-parties">
        <div>
          <div class="inv-party-lbl">Billed to</div>
          <div class="inv-party-name">${d.customer?.name||'—'}</div>
          <div class="inv-party-info">
            ${d.customer?.email||''}
            ${d.customer?.business_name ? '<br>'+d.customer.business_name : ''}
            ${d.customer?.address       ? '<br>'+d.customer.address       : ''}
            ${d.customer?.state         ? ', '+d.customer.state           : ''}
          </div>
          ${buyerGst}
        </div>
        <div>
          <div class="inv-party-lbl">Payment reference</div>
          <div style="font-size:11.5px;color:var(--text-3);margin-bottom:3px">Payment ID</div>
          <div style="font-family:var(--mono);font-size:11px;color:var(--text-2)">${d.payment_id||'—'}</div>
          ${d.expires_at ? `<div style="margin-top:8px;font-size:11.5px;color:var(--text-3)">Valid until</div><div style="font-size:12.5px;font-weight:600;color:var(--text)">${fd(d.expires_at)}</div>` : ''}
        </div>
      </div>
      <div class="inv-divider"></div>
      <table class="inv-table">
        <thead><tr>
          <th style="width:55%">Description</th>
          <th>${isCredit ? 'Credits' : 'Billing'}</th>
          <th>Amount</th>
        </tr></thead>
        <tbody>
          <tr>
            <td>
              <div style="font-weight:600">${planLabel}</div>
              <div class="inv-table-sub">${isCredit ? 'Try-on credit pack — never expires' : 'BoutiqueAI subscription plan'}</div>
            </td>
            <td style="text-align:left;font-size:12.5px;color:var(--text-2)">
              ${isCredit ? `<strong style="font-family:var(--mono)">${(d.credits||0).toLocaleString('en-IN')}</strong> credits` : billing || '—'}
            </td>
            <td>${ri(hasGst ? d.base_amount : d.amount_inr)}</td>
          </tr>
          ${hasGst ? `<tr><td style="color:var(--text-3);font-size:11.5px">GST @ ${d.gst_rate}%</td><td></td><td style="color:var(--text-3)">${ri(d.gst_amount)}</td></tr>` : ''}
        </tbody>
      </table>
      <div style="display:flex;justify-content:flex-end">
        <div class="inv-totals">
          <div class="inv-total-row grand"><span>Total paid</span><span class="inv-total-amt">${ri(d.amount_inr)}</span></div>
          <div class="inv-total-row" style="font-size:10.5px;color:var(--text-3);padding-top:3px"><span>Currency</span><span>INR</span></div>
        </div>
      </div>
      <div class="inv-footer">
        <div class="inv-footer-note">Thank you for your business!<br>Support: ${d.seller?.email||'support@boutiquesaas.aasaitech.in'}</div>
        <div style="font-size:10.5px;color:var(--text-3);text-align:right">
          ${new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}<br>
          <span style="font-family:var(--mono)">${d.invoice_number}</span>
        </div>
      </div>`
  }


  return (
    <Layout title="Account Settings">
      <div className="content" style={{maxWidth:1080}}>
        <style>{`
          .acc-layout{display:grid;grid-template-columns:200px 1fr;gap:22px;align-items:start}
          .acc-nav{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:8px;position:sticky;top:76px;box-shadow:var(--sh-sm)}
          .acc-nav-section{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);padding:10px 12px 6px}
          .anav{display:flex;align-items:center;gap:9px;padding:10px 12px;border-radius:10px;font-size:13px;font-weight:600;color:var(--text-2);cursor:pointer;transition:var(--t);border:none;background:none;font-family:var(--font);width:100%;text-align:left}
          .anav:hover{background:var(--surface-2);color:var(--text)}
          .anav.active{background:rgba(124,111,255,.1);color:var(--accent)}
          .anav-emoji{font-size:15px;width:20px;text-align:center;flex-shrink:0}
          .anav-div{height:1px;background:var(--border);margin:6px 4px}
          .s-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;overflow:hidden;box-shadow:var(--sh-sm)}
          .s-card-hd{padding:18px 22px 14px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px}
          .s-card-emoji{width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0}
          .s-card-title{font-size:14px;font-weight:700;letter-spacing:-.01em}
          .s-card-sub{font-size:12px;color:var(--text-2);margin-top:1px}
          .s-card-body{padding:20px 22px;display:flex;flex-direction:column;gap:14px}
          .field-row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
          .s-field{display:flex;flex-direction:column;gap:6px}
          .s-label{font-size:11.5px;font-weight:600;color:var(--text-2)}
          .s-input{height:42px;padding:0 14px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface-2);font-size:13.5px;color:var(--text);font-family:var(--font);outline:none;transition:var(--t);width:100%;box-sizing:border-box}
          .s-input:focus{border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px rgba(124,111,255,.1)}
          .s-input::placeholder{color:var(--text-3)}
          .s-input[readonly]{color:var(--text-2);cursor:default;opacity:.7}
          .s-select{height:42px;padding:0 14px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface-2);font-size:13.5px;color:var(--text);font-family:var(--font);outline:none;transition:var(--t);width:100%;box-sizing:border-box;cursor:pointer}
          .s-select:focus{border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px rgba(124,111,255,.1)}
          .s-textarea{width:100%;border-radius:10px;border:1.5px solid var(--border);background:var(--surface-2);font-size:13.5px;color:var(--text);font-family:var(--font);outline:none;transition:var(--t);padding:12px 14px;resize:vertical;box-sizing:border-box;min-height:100px}
          .s-textarea:focus{border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px rgba(124,111,255,.1)}
          .phone-wrap{display:flex;height:42px;border-radius:10px;border:1.5px solid var(--border);background:var(--surface-2);overflow:hidden;transition:var(--t)}
          .phone-wrap:focus-within{border-color:var(--accent);background:var(--surface);box-shadow:0 0 0 3px rgba(124,111,255,.1)}
          .phone-prefix{display:flex;align-items:center;gap:6px;padding:0 12px;border-right:1px solid var(--border);font-size:13px;font-weight:600;color:var(--text-2);background:var(--surface-3);white-space:nowrap;flex-shrink:0}
          .phone-input{flex:1;border:none;outline:none;background:none;padding:0 14px;font-size:13.5px;color:var(--text);font-family:var(--font)}
          .phone-input::placeholder{color:var(--text-3)}
          .s-btn-row{padding:14px 22px;border-top:1px solid var(--border);display:flex;align-items:center;gap:10px}
          .btn-save{display:inline-flex;align-items:center;gap:7px;padding:10px 20px;border-radius:10px;background:linear-gradient(135deg,var(--accent),var(--accent-3));color:#fff;font-size:13.5px;font-weight:700;border:none;cursor:pointer;transition:var(--t);font-family:var(--font);box-shadow:0 4px 16px rgba(124,111,255,.25)}
          .btn-save:hover{transform:translateY(-1px);box-shadow:0 8px 24px rgba(124,111,255,.4)}
          .btn-save:disabled{opacity:.6;cursor:not-allowed;transform:none;box-shadow:none}
          .info-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
          .info-tile{background:var(--surface-2);border:1px solid var(--border);border-radius:12px;padding:14px 16px}
          .info-tile-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-3);margin-bottom:6px}
          .info-tile-val{font-size:14px;font-weight:800;line-height:1;letter-spacing:-.02em}
          .support-cats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
          .support-cat-btn{padding:10px 8px;border:1.5px solid var(--border);border-radius:10px;cursor:pointer;text-align:center;font-size:12px;font-weight:600;transition:.15s;background:var(--surface);font-family:var(--font);color:var(--text-2)}
          .support-cat-btn:hover,.support-cat-btn.sel{border-color:var(--accent);background:var(--accent-dim);color:var(--accent)}
          .ticket-row{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--border)}
          .ticket-row:last-child{border-bottom:none}
          .pay-row{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border)}
          .pay-row:last-child{border-bottom:none}
          @media(max-width:860px){
            .acc-layout{grid-template-columns:1fr}
            /* Nav becomes a horizontal scrollable tab bar */
            .acc-nav{
              position:static;display:flex;flex-direction:row;flex-wrap:nowrap;
              gap:4px;padding:6px;overflow-x:auto;scrollbar-width:none;
              -webkit-overflow-scrolling:touch;border-radius:14px;
              width:100%;max-width:100%;box-sizing:border-box;min-width:0;
            }
            .acc-nav::-webkit-scrollbar{display:none}
            .acc-nav-section{display:none}
            .anav-div{display:none}
            .anav{width:auto!important;padding:8px 14px!important;white-space:nowrap;flex-shrink:0;font-size:12px!important;border-radius:9px!important}
            .anav-emoji{font-size:13px!important}
            /* Content panel: prevent grid child overflow */
            .acc-content{min-width:0;width:100%;overflow-x:hidden}
            /* Save button full width */
            .btn-save{width:100%;justify-content:center}
            .s-btn-row{padding:14px 18px;flex-direction:column;align-items:stretch}
            /* Card inputs fully contained */
            .s-card{max-width:100%;overflow:hidden}
            .s-input,.s-select,.s-textarea,.phone-wrap{max-width:100%;box-sizing:border-box}
          }
          @media(max-width:560px){
            .field-row{grid-template-columns:1fr}
            .info-grid{grid-template-columns:1fr}
            .support-cats{grid-template-columns:repeat(2,1fr)}
          }
          /* ── Invoice styles ── */
          .inv-brand{font-size:20px;font-weight:800;color:var(--accent);letter-spacing:-.03em}
          .inv-brand span{color:var(--text-3);font-weight:400}
          .inv-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:22px}
          .inv-meta{text-align:right}
          .inv-meta-tag{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--text-3);margin-bottom:4px}
          .inv-meta-num{font-family:var(--mono);font-size:14px;font-weight:700;color:var(--text);margin-bottom:2px}
          .inv-meta-date{font-size:11.5px;color:var(--text-3)}
          .inv-divider{height:1px;background:var(--border);margin:18px 0}
          .inv-parties{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px}
          .inv-party-lbl{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--text-3);margin-bottom:6px}
          .inv-party-name{font-size:13.5px;font-weight:700;color:var(--text);margin-bottom:3px}
          .inv-party-info{font-size:12px;color:var(--text-2);line-height:1.6}
          .inv-gstin{display:inline-block;margin-top:4px;font-family:var(--mono);font-size:11px;background:var(--surface-3);border:1px solid var(--border-md);border-radius:5px;padding:2px 7px;color:var(--text-2)}
          .inv-table{width:100%;border-collapse:collapse;margin-bottom:18px}
          .inv-table th{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--text-3);padding:7px 10px;border-bottom:2px solid var(--border-md);text-align:left}
          .inv-table th:last-child{text-align:right}
          .inv-table td{padding:10px;font-size:12.5px;color:var(--text);border-bottom:1px solid var(--border);vertical-align:top}
          .inv-table td:last-child{text-align:right;font-family:var(--mono);font-weight:600}
          .inv-table tr:last-child td{border-bottom:none}
          .inv-table-sub{font-size:11px;color:var(--text-3);margin-top:1px}
          .inv-totals{margin-left:auto;width:210px}
          .inv-total-row{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;color:var(--text-2);padding:3px 0}
          .inv-total-row.grand{font-size:15px;font-weight:800;color:var(--text);padding-top:8px;margin-top:5px;border-top:2px solid var(--border-md)}
          .inv-total-amt{font-family:var(--mono);font-weight:600}
          .inv-total-row.grand .inv-total-amt{color:var(--accent)}
          .inv-paid-badge{display:inline-flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:3px 10px;border-radius:20px;background:rgba(74,222,128,.12);color:#16a34a;border:1px solid rgba(74,222,128,.22)}
          .inv-footer{margin-top:20px;padding-top:14px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center}
          .inv-footer-note{font-size:11px;color:var(--text-3);line-height:1.6}
          @keyframes accSpin{to{transform:rotate(360deg)}}
        `}</style>

        {/* Page heading */}
        <div style={{marginBottom:22}}>
          <h1 style={{fontSize:22,fontWeight:800,letterSpacing:'-.04em',marginBottom:4}}>Account Settings</h1>
          <p style={{fontSize:13,color:'var(--text-2)'}}>Manage your profile, billing, and workspace preferences.</p>
        </div>

        <div className="acc-layout">
          {/* Left nav */}
          <nav className="acc-nav">
            <div className="acc-nav-section">Account</div>
            {tabNav.map((item,i) => item===null
              ? <div key={i} className="anav-div"/>
              : (
                <button key={item.id} className={`anav${activeTab===item.id?' active':''}`} onClick={()=>setActiveTab(item.id)}>
                  <span className="anav-emoji">{item.emoji}</span>
                  {item.label}
                </button>
              )
            )}
          </nav>

          {/* Main panel */}
          <div className="acc-content" style={{display:'flex',flexDirection:'column',gap:16}}>

            {/* ── PROFILE ── */}
            {activeTab==='profile'&&(<>
              <div className="s-card">
                <div style={{padding:'20px 22px 16px',display:'flex',alignItems:'center',gap:16,borderBottom:'1px solid var(--border)'}}>
                  <div style={{width:52,height:52,borderRadius:14,background:'linear-gradient(135deg,var(--accent),var(--accent-3))',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,fontWeight:800,color:'#fff',flexShrink:0}}>
                    {(account?.name||user?.name||'?').charAt(0).toUpperCase()}
                  </div>
                  <div style={{flex:1,minWidth:0,overflow:'hidden'}}>
                    <div style={{fontSize:16,fontWeight:800,letterSpacing:'-.02em',marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{account?.name||user?.name||'—'}</div>
                    <div style={{fontSize:12.5,color:'var(--text-3)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{account?.email||user?.email||''}</div>
                  </div>
                  <span style={{padding:'4px 12px',borderRadius:20,fontSize:11,fontWeight:700,background:'var(--accent-dim)',color:'var(--accent)',border:'1px solid rgba(124,111,255,.2)',textTransform:'uppercase',letterSpacing:'.05em',flexShrink:0,whiteSpace:'nowrap'}}>
                    {account?.plan||'free'}
                  </span>
                </div>
                <div className="s-card-body">
                  <div className="s-field"><label className="s-label">Display Name</label><input className="s-input" value={profile.name} onChange={e=>setProfile(p=>({...p,name:e.target.value}))} placeholder="Your full name"/></div>
                  <div className="s-field"><label className="s-label">Email Address</label><input className="s-input" value={account?.email||''} readOnly/></div>
                  <div className="s-field">
                    <label className="s-label">Phone (Optional)</label>
                    <div className="phone-wrap">
                      <div className="phone-prefix">🇮🇳 +91</div>
                      <input className="phone-input" value={profile.phone} onChange={e=>setProfile(p=>({...p,phone:e.target.value}))} placeholder="98765 43210" maxLength={12}/>
                    </div>
                  </div>
                </div>
                <div className="s-btn-row">
                  <button className="btn-save" disabled={savingProfile} onClick={saveProfile}>{savingProfile?'Saving…':'Save Changes'}</button>
                </div>
              </div>

              {/* Account info */}
              <div className="s-card">
                <div className="s-card-hd">
                  <div className="s-card-emoji" style={{background:'rgba(59,130,246,.1)'}}>ℹ️</div>
                  <div><div className="s-card-title">Account Details</div></div>
                </div>
                <div className="s-card-body">
                  <div className="info-grid">
                    <div className="info-tile">
                      <div className="info-tile-lbl">Member Since</div>
                      <div className="info-tile-val" style={{fontSize:13}}>{fmtDate(account?.created_at)}</div>
                    </div>
                    <div className="info-tile">
                      <div className="info-tile-lbl">Login Method</div>
                      <div className="info-tile-val" style={{display:'flex',alignItems:'center',gap:6,fontSize:13}}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                        Google
                      </div>
                    </div>
                    <div className="info-tile">
                      <div className="info-tile-lbl">Account ID</div>
                      <div className="info-tile-val" style={{fontFamily:'var(--mono)',fontSize:11,color:'var(--text-2)',letterSpacing:0,fontWeight:600}}>…{(account?._id||'—').slice(-10)}</div>
                    </div>
                  </div>

                  {/* Custom domain note */}
                  <div style={{display:'flex',alignItems:'flex-start',gap:10,padding:'12px 14px',background:'var(--accent-dim)',border:'1px solid rgba(124,111,255,.2)',borderRadius:12,fontSize:12.5,color:'var(--text-2)',lineHeight:1.6}}>
                    <span style={{fontSize:16,flexShrink:0}}>🌐</span>
                    <div>
                      <strong style={{color:'var(--text)'}}>Custom Domain?</strong> Each agent has its own custom domain — set it inside <button onClick={()=>navigate('/agents')} style={{color:'var(--accent)',fontWeight:700,background:'none',border:'none',cursor:'pointer',fontFamily:'var(--font)',padding:0,fontSize:'inherit'}}>My Agents → Edit Agent → Step 1</button>.
                    </div>
                  </div>

                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'13px 16px',background:'var(--red-dim)',border:'1px solid var(--red-border)',borderRadius:12}}>
                    <div>
                      <div style={{fontSize:'13.5px',fontWeight:700,color:'var(--red)',marginBottom:2}}>Delete Account</div>
                      <div style={{fontSize:'12px',color:'var(--text-2)'}}>Permanently removes your account and all data.</div>
                    </div>
                    <button onClick={()=>toast('Contact support to delete your account.','info')} style={{padding:'8px 14px',borderRadius:8,background:'var(--red-dim)',border:'1px solid var(--red-border)',color:'var(--red)',fontSize:'12.5px',fontWeight:700,cursor:'pointer',fontFamily:'var(--font)',whiteSpace:'nowrap'}}>Delete</button>
                  </div>
                </div>
              </div>
            </>)}

            {/* ── GST ── */}
            {activeTab==='gst'&&(
              <div className="s-card">
                <div className="s-card-hd">
                  <div className="s-card-emoji" style={{background:'rgba(34,197,94,.1)'}}>📄</div>
                  <div><div className="s-card-title">GST Details</div><div className="s-card-sub">Required for GST-compliant tax invoices on payments</div></div>
                </div>
                <div className="s-card-body">
                  <div className="field-row">
                    <div className="s-field"><label className="s-label">GSTIN</label><input className="s-input" value={gst.gstin} onChange={e=>setGst(g=>({...g,gstin:e.target.value.toUpperCase()}))} placeholder="22AAAAA0000A1Z5" maxLength={15}/></div>
                    <div className="s-field"><label className="s-label">Business Name (as on GST)</label><input className="s-input" value={gst.business_name} onChange={e=>setGst(g=>({...g,business_name:e.target.value}))} placeholder="Your Business Pvt Ltd"/></div>
                  </div>
                  <div className="s-field"><label className="s-label">Registered Address</label><input className="s-input" value={gst.address} onChange={e=>setGst(g=>({...g,address:e.target.value}))} placeholder="123, MG Road, Chennai — 600001"/></div>
                  <div className="s-field">
                    <label className="s-label">State</label>
                    <select className="s-select" value={gst.state} onChange={e=>setGst(g=>({...g,state:e.target.value}))}>
                      <option value="">Select State</option>
                      {INDIAN_STATES.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div style={{fontSize:12.5,color:'var(--text-2)',padding:'14px 16px',background:'var(--accent-dim)',border:'1px solid rgba(124,111,255,.2)',borderRadius:10,lineHeight:1.65}}>
                    <div style={{fontWeight:700,color:'var(--text)',marginBottom:4}}>How GST billing works</div>
                    Once you save your GSTIN here, all future invoices — for plan payments and credit purchases — will automatically include:
                    <ul style={{margin:'8px 0 0 0',paddingLeft:18,display:'flex',flexDirection:'column',gap:4}}>
                      <li>Your GSTIN on the invoice (under "Billed to")</li>
                      <li>A GST breakdown row showing base amount + GST @18%</li>
                      <li>Total amount inclusive of GST</li>
                    </ul>
                    <div style={{marginTop:8,fontSize:11.5,color:'var(--text-3)'}}>You can download or print any invoice from the <strong style={{color:'var(--text)'}}>Billing tab</strong> using the "Get Invoice" button.</div>
                  </div>
                </div>
                <div className="s-btn-row"><button className="btn-save" disabled={savingGst} onClick={saveGst}>{savingGst?'Saving…':'Save GST Details'}</button></div>
              </div>
            )}

            {/* ── BILLING ── */}
            {activeTab==='billing'&&(<>
              <div className="s-card">
                <div className="s-card-hd">
                  <div className="s-card-emoji" style={{background:'rgba(124,111,255,.1)'}}>💳</div>
                  <div><div className="s-card-title">Billing Overview</div><div className="s-card-sub">Your current plan and credit balance</div></div>
                </div>
                <div className="s-card-body">
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
                    <div className="info-tile">
                      <div className="info-tile-lbl">Current Plan</div>
                      <div className="info-tile-val" style={{fontSize:13,textTransform:'uppercase',color:'var(--accent)'}}>{account?.plan||'Free'}</div>
                    </div>
                    <div className="info-tile">
                      <div className="info-tile-lbl">Credits Remaining</div>
                      <div className="info-tile-val" style={{fontFamily:'var(--mono)',color:'var(--accent)'}}>{(account?.credits||0).toLocaleString('en-IN')}</div>
                    </div>
                    <div className="info-tile">
                      <div className="info-tile-lbl">Renews / Expires</div>
                      <div className="info-tile-val" style={{fontSize:12}}>{fmtDate(account?.expires_at)}</div>
                    </div>
                  </div>
                  <button onClick={()=>navigate('/payments')} style={{display:'inline-flex',alignItems:'center',gap:7,padding:'10px 18px',borderRadius:10,background:'linear-gradient(135deg,var(--accent),var(--accent-3))',color:'#fff',fontSize:'13.5px',fontWeight:700,border:'none',cursor:'pointer',fontFamily:'var(--font)',alignSelf:'flex-start',boxShadow:'0 4px 14px rgba(124,111,255,.25)'}}>
                    ⚡ Manage Plans & Top Up Credits →
                  </button>
                </div>
              </div>

              <div className="s-card">
                <div className="s-card-hd">
                  <div className="s-card-emoji" style={{background:'rgba(34,197,94,.1)'}}>🧾</div>
                  <div><div className="s-card-title">Payment History</div></div>
                </div>
                <div style={{padding:'10px 22px 18px'}}>
                  {payHistory.length===0
                    ?<div style={{color:'var(--text-3)',fontSize:13,textAlign:'center',padding:'28px 0'}}>No plan payments yet.</div>
                    :payHistory.map((h,i)=>(
                      <div key={i} className="pay-row">
                        <div>
                          <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:3}}>
                            <span style={{display:'inline-flex',alignItems:'center',fontSize:'11.5px',fontWeight:700,padding:'3px 9px',borderRadius:20,background:'var(--accent-dim)',color:'var(--accent)'}}>
                              {h.plan_name||h.plan||'Plan'}
                            </span>
                            <span style={{fontSize:11,color:'var(--text-3)',textTransform:'capitalize'}}>{h.billing||''}</span>
                          </div>
                          <div style={{fontSize:11,color:'var(--text-3)'}}>{fmtDate(h.paid_at||h.created_at)}{h.expires_at?` · expires ${fmtDate(h.expires_at)}`:''}</div>
                        </div>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{textAlign:'right'}}>
                            <div style={{fontFamily:'var(--mono)',fontWeight:700,fontSize:'13.5px',color:'var(--text)'}}>₹{(h.amount_inr||h.amount||0).toLocaleString('en-IN')}</div>
                            <span style={{fontSize:'10.5px',fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em',padding:'2px 7px',borderRadius:20,background:'rgba(74,222,128,.12)',color:'#16a34a'}}>{h.status||'paid'}</span>
                          </div>
                          <button onClick={()=>openInvoice(h._id,'plan')} style={{flexShrink:0,padding:'6px 12px',borderRadius:8,border:'1px solid var(--border-md)',background:'var(--surface-2)',fontSize:12,fontWeight:600,color:'var(--text-2)',cursor:'pointer',fontFamily:'var(--font)',whiteSpace:'nowrap',transition:'var(--t)'}}
                            onMouseEnter={e=>{e.currentTarget.style.background='var(--accent-dim)';e.currentTarget.style.color='var(--accent)';e.currentTarget.style.borderColor='var(--accent)'}}
                            onMouseLeave={e=>{e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text-2)';e.currentTarget.style.borderColor='var(--border-md)'}}>
                            Get Invoice
                          </button>
                        </div>
                      </div>
                    ))
                  }
                </div>
                {creditHistory.length>0&&(
                  <>
                    <div style={{height:1,background:'var(--border)',margin:'0 22px'}}/>
                    <div style={{padding:'14px 22px 6px',fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.08em',color:'var(--text-3)'}}>Credit Purchases</div>
                    <div style={{padding:'0 22px 18px'}}>
                      {creditHistory.map((t,i)=>(
                        <div key={i} className="pay-row">
                          <div>
                            <div style={{fontSize:13,fontWeight:700,marginBottom:2}}>{t.label||t.pack_id||'Credit purchase'}</div>
                            <div style={{fontSize:11,color:'var(--text-3)'}}>{fmtDate(t.completed_at||t.created_at)}</div>
                          </div>
                          <div style={{display:'flex',alignItems:'center',gap:10}}>
                            <div style={{textAlign:'right'}}>
                              <div style={{fontFamily:'var(--mono)',fontWeight:800,fontSize:17,color:'var(--accent)'}}>+{(t.credits||0).toLocaleString('en-IN')}</div>
                              <div style={{fontSize:'11.5px',color:'var(--text-3)'}}>₹{(t.price_inr||0).toLocaleString('en-IN')}</div>
                            </div>
                            <button onClick={()=>openInvoice(t._id,'credit')} style={{flexShrink:0,padding:'6px 12px',borderRadius:8,border:'1px solid var(--border-md)',background:'var(--surface-2)',fontSize:12,fontWeight:600,color:'var(--text-2)',cursor:'pointer',fontFamily:'var(--font)',whiteSpace:'nowrap',transition:'var(--t)'}}
                              onMouseEnter={e=>{e.currentTarget.style.background='var(--accent-dim)';e.currentTarget.style.color='var(--accent)';e.currentTarget.style.borderColor='var(--accent)'}}
                              onMouseLeave={e=>{e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text-2)';e.currentTarget.style.borderColor='var(--border-md)'}}>
                              Get Invoice
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>)}

            {/* ── SUPPORT ── */}
            {activeTab==='support'&&(<>
              <div className="s-card">
                <div className="s-card-hd">
                  <div className="s-card-emoji" style={{background:'rgba(245,158,11,.1)'}}>🎧</div>
                  <div><div className="s-card-title">Raise a Support Request</div><div className="s-card-sub">We reply to your registered email within 24 hours</div></div>
                </div>
                <div className="s-card-body">
                  <div>
                    <div className="s-label" style={{marginBottom:8}}>Category</div>
                    <div className="support-cats">
                      {SUPPORT_CATS.map(c=>(
                        <button key={c.id} className={`support-cat-btn${supCat===c.id?' sel':''}`} onClick={()=>setSupCat(c.id)}>{c.label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="s-field"><label className="s-label">Subject</label><input className="s-input" value={supSubject} onChange={e=>setSupSubject(e.target.value)} placeholder="Brief description of your issue"/></div>
                  <div className="s-field"><label className="s-label">Message</label><textarea className="s-textarea" value={supMessage} onChange={e=>setSupMessage(e.target.value)} rows={4} placeholder="Describe your issue in detail…"/></div>
                </div>
                <div className="s-btn-row" style={{justifyContent:'space-between'}}>
                  <span style={{fontSize:12,color:'var(--text-3)'}}>📧 Replies go to your registered email</span>
                  <button className="btn-save" disabled={submittingSupport} onClick={submitSupport}>{submittingSupport?'Submitting…':'Submit Request'}</button>
                </div>
              </div>

              {tickets.length>0&&(
                <div className="s-card">
                  <div className="s-card-hd" style={{justifyContent:'space-between'}}>
                    <div style={{display:'flex',alignItems:'center',gap:10}}>
                      <div className="s-card-emoji" style={{background:'rgba(124,111,255,.1)'}}>📋</div>
                      <div className="s-card-title">My Tickets</div>
                    </div>
                    <span className="badge badge-accent">{tickets.length}</span>
                  </div>
                  <div style={{padding:'8px 22px 16px'}}>
                    {tickets.map((t,i)=>(
                      <div key={i} className="ticket-row">
                        <div style={{width:34,height:34,borderRadius:9,background:'var(--accent-dim)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,fontSize:16}}>🎫</div>
                        <div style={{flex:1}}>
                          <div style={{fontSize:13,fontWeight:700,marginBottom:2}}>{t.subject}</div>
                          <div style={{fontSize:11,color:'var(--text-3)'}}>{t.category||''} · {fmtDate(t.created_at)}</div>
                        </div>
                        <span style={{fontSize:10,padding:'2px 8px',borderRadius:20,background:t.status==='open'?'var(--green-dim)':'var(--surface-3)',color:t.status==='open'?'var(--green)':'var(--text-3)',border:`1px solid ${t.status==='open'?'var(--green-border)':'var(--border)'}`,fontWeight:700,whiteSpace:'nowrap'}}>{t.status||'open'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>)}

            {/* ── SECURITY ── */}
            {activeTab==='security'&&(
              <div className="s-card">
                <div className="s-card-hd">
                  <div className="s-card-emoji" style={{background:'rgba(34,197,94,.1)'}}>🔒</div>
                  <div><div className="s-card-title">Security Settings</div><div className="s-card-sub">Manage your login and account access</div></div>
                </div>
                <div className="s-card-body">
                  <div style={{display:'flex',alignItems:'flex-start',gap:14,padding:'14px 16px',background:'var(--green-dim)',border:'1px solid var(--green-border)',borderRadius:12}}>
                    <span style={{fontSize:20,flexShrink:0}}>✅</span>
                    <div>
                      <div style={{fontSize:13.5,fontWeight:700,color:'var(--green)',marginBottom:3}}>Google OAuth Active</div>
                      <div style={{fontSize:12.5,color:'var(--text-2)'}}>Your account is secured with Google Sign-In. No password needed.</div>
                    </div>
                  </div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 16px',background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:12}}>
                    <div>
                      <div style={{fontSize:13.5,fontWeight:600,marginBottom:2}}>Active Sessions</div>
                      <div style={{fontSize:12,color:'var(--text-3)'}}>Sign out all active sessions across devices</div>
                    </div>
                    <button style={{padding:'8px 14px',borderRadius:8,background:'var(--surface-3)',color:'var(--text-2)',border:'1px solid var(--border)',fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:'var(--font)'}}>Sign Out All</button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    {/* ── Invoice Modal ── */}
    {invoice && (
      <div onClick={e=>e.target===e.currentTarget&&closeInvoice()} style={{position:'fixed',inset:0,zIndex:9998,background:'rgba(0,0,0,.6)',display:'flex',alignItems:'flex-start',justifyContent:'center',overflow:'auto',padding:'24px 16px'}}>
        <div style={{background:'var(--surface)',borderRadius:16,width:'100%',maxWidth:660,boxShadow:'0 20px 60px rgba(0,0,0,.3)',position:'relative',margin:'auto'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 22px',borderBottom:'1px solid var(--border)',gap:10}}>
            <div style={{fontSize:'13.5px',fontWeight:700,color:'var(--text)'}}>Invoice</div>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              {invoice!=='loading'&&invoice!=='error'&&(
                <button onClick={printInvoice} style={{padding:'6px 14px',borderRadius:8,background:'var(--surface-2)',color:'var(--text)',fontSize:12,fontWeight:600,border:'1px solid var(--border-md)',cursor:'pointer',fontFamily:'var(--font)'}}>Print / Save PDF</button>
              )}
              <button onClick={closeInvoice} style={{padding:'6px 14px',borderRadius:8,background:'var(--surface-3)',color:'var(--text-2)',fontSize:12,fontWeight:600,border:'1px solid var(--border-md)',cursor:'pointer',fontFamily:'var(--font)'}}>Close</button>
            </div>
          </div>
          <div style={{padding:'30px 34px'}}>
            {invoice==='loading'&&(
              <div style={{textAlign:'center',padding:'44px 24px',color:'var(--text-3)',fontSize:13}}>
                <div style={{width:32,height:32,border:'3px solid var(--border-md)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'accSpin .8s linear infinite',margin:'0 auto 12px'}}/>
                Loading invoice…
              </div>
            )}
            {invoice==='error'&&<div style={{textAlign:'center',padding:'44px 24px',color:'var(--text-3)',fontSize:13}}>Could not load invoice. {invoiceError}</div>}
            {invoice&&invoice!=='loading'&&invoice!=='error'&&(
              <div dangerouslySetInnerHTML={{__html:renderInvoiceHtml(invoice)}}/>
            )}
          </div>
        </div>
      </div>
    )}
    <div id="acc-invoice-print-area" style={{display:'none'}}/>
    <style>{`@media print{body>*:not(#acc-invoice-print-area){display:none!important}#acc-invoice-print-area{display:block!important;font-family:'Plus Jakarta Sans',Arial,sans-serif;padding:40px 48px}}`}</style>
    </Layout>
  )
}
