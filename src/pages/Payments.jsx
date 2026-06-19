import { useState, useEffect } from 'react'
import { apiFetch, fmtDate } from '../utils/api'
import { useAuth, PLAN_LABELS } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Layout from '../components/Layout'

const FALLBACK_PLANS = [
  {id:'free',name:'Free',popular:false,price_inr:{monthly:0,yearly:0},limits:{credits_included:50,credits_included_yearly:0},features:[{text:'50 credits on signup (first month only)'},{text:'~25 try-ons at balanced quality'},{text:'Unlimited AI agents'}],cta:'Free Plan'},
  {id:'standard',name:'Standard',popular:false,price_inr:{monthly:2499,yearly:24990},limits:{credits_included:500,credits_included_yearly:6000},savings_inr:{yearly:4998},features:[{text:'500 credits every month'},{text:'~250 try-ons/month at balanced quality'},{text:'Up to 20 images/day'}],cta:'Get Standard'},
  {id:'pro',name:'Pro Store',popular:true,price_inr:{monthly:7499,yearly:74990},limits:{credits_included:3000,credits_included_yearly:36000},savings_inr:{yearly:14998},features:[{text:'3,000 credits every month'},{text:'~1,500 try-ons/month at balanced quality'},{text:'Up to 100 images/day'}],cta:'Get Pro Store'},
  {id:'business',name:'Business',popular:false,price_inr:{monthly:14999,yearly:161989},limits:{credits_included:7500,credits_included_yearly:90000},savings_inr:{yearly:17999},features:[{text:'7,500 credits every month'},{text:'~3,750 try-ons/month at balanced quality'},{text:'Up to 300 images/day'}],cta:'Get Business'},
]
const FALLBACK_PACKAGES = [
  {id:'pack_500',label:'Buy 500 Credits',credits:500,price_inr:1999,price_per_credit:'₹4'},
  {id:'pack_2000',label:'Buy 2,000 Credits',credits:2000,price_inr:6999,price_per_credit:'₹3.5',tag:'Best Value'},
  {id:'pack_10000',label:'Buy 10,000 Credits',credits:10000,price_inr:29999,price_per_credit:'₹3'},
]

// PlanCard extracted as proper component — hooks must not be called inside .map()
function PlanCard({ plan, isCurrent, isUpgrade, yearly, paying, onPay }) {
  const [moreOpen, setMoreOpen] = useState(false)
  const price = (plan.price_inr||{})[yearly?'yearly':'monthly']||0
  const isFree = price===0 && !plan.contact
  const credits = yearly?(plan.limits?.credits_included_yearly||0):(plan.limits?.credits_included||0)
  const savings = yearly?(plan.savings_inr?.yearly||0):0
  const feats = plan.features||[]
  const core = feats.slice(0,3), more = feats.slice(3)
  const chipBg = isFree?'rgba(34,197,94,.12)':'var(--accent-dim)'
  const chipBd = isFree?'rgba(34,197,94,.25)':'rgba(124,111,255,.22)'
  const chipColor = isFree?'var(--green,#16a34a)':'var(--accent)'
  return (
    <div className={`plan-card-p${plan.popular?' popular':''}${isCurrent?' current':''}`}>
      {(plan.popular||isCurrent)&&<div className="plan-pill-wrap"><span className={isCurrent?'plan-pill-current':'plan-pill-popular'}>{isCurrent?'✓ Current':'Popular'}</span></div>}
      <div className="plan-name">{plan.id==='free'?'🆓':plan.id==='standard'?'⚡':plan.id==='pro'?'🚀':'🎬'} {plan.name}</div>
      {isFree?<div className="plan-price" style={{fontSize:22}}>Free</div>:plan.contact?<div className="plan-price" style={{fontSize:20}}>Custom</div>:<div className="plan-price">₹{price.toLocaleString('en-IN')}<span>/{yearly?'yr':'mo'}</span></div>}
      <div className="plan-save">{savings>0?`🎉 Save ₹${savings.toLocaleString('en-IN')}`:''}</div>
      {credits>0&&<div className="plan-credits-chip" style={{background:chipBg,border:`1px solid ${chipBd}`,color:chipColor}}>⚡ {isFree?`${credits} credits on signup`:yearly?`${credits.toLocaleString('en-IN')} credits (12 mo)`:`${credits.toLocaleString('en-IN')} credits/mo`}</div>}
      <div className="plan-divider"/>
      <div className="plan-core">
        {core.map((f,fi)=><div key={fi} className="plan-feat"><span className="plan-feat-check">✓</span><span>{f.text}</span></div>)}
        {more.length>0&&<>
          <div className={`plan-more${moreOpen?' open':''}`}>{more.map((f,fi)=><div key={fi} className="plan-feat"><span className="plan-feat-check">✓</span><span>{f.text}</span></div>)}</div>
          <button className="plan-more-btn" onClick={()=>setMoreOpen(o=>!o)}>{moreOpen?'▴ Less':'▾ More features'}</button>
        </>}
      </div>
      <div className="plan-action">
        {isCurrent
          ?<button disabled style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',padding:11,borderRadius:10,fontSize:'13.5px',fontWeight:700,border:'1.5px solid var(--border-md)',background:'var(--surface-2)',cursor:'not-allowed',color:'var(--text-3)',fontFamily:'var(--font)'}}>✓ Current Plan</button>
          :plan.contact?<button style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',padding:11,borderRadius:10,fontSize:'13.5px',fontWeight:700,border:'1.5px solid var(--border-md)',background:'var(--surface-2)',cursor:'pointer',color:'var(--text-2)',fontFamily:'var(--font)'}}>💬 Contact Sales</button>
          :isFree?<button disabled style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',padding:11,borderRadius:10,fontSize:'13.5px',fontWeight:700,border:'1.5px solid var(--border-md)',background:'var(--surface-2)',cursor:'not-allowed',color:'var(--text-3)',fontFamily:'var(--font)'}}>Free Plan</button>
          :isUpgrade?<button className="btn-gradient-p" disabled={paying===plan.id} onClick={()=>onPay(plan.id)}>{paying===plan.id?'Processing…':`⬆️ ${plan.cta||'Upgrade'}`}</button>
          :<button style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',padding:11,borderRadius:10,fontSize:'13.5px',fontWeight:700,border:'1.5px solid var(--border-md)',background:'var(--surface-2)',cursor:'pointer',color:'var(--text-2)',fontFamily:'var(--font)'}} onClick={()=>onPay(plan.id)}>Contact Us</button>
        }
      </div>
    </div>
  )
}

// /credits/balance transactions shape: { _id, pack_id, label, credits, price_inr, completed_at }
function fmtCreditType(item) {
  const cr = item.credits || item.credits_added || 0
  const color = 'var(--accent)'
  return { label: `+${cr.toLocaleString('en-IN')}`, color }
}

export default function Payments() {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('credits')
  const [subTab, setSubTab] = useState('plan')
  const [yearly, setYearly] = useState(false)
  const [plans, setPlans] = useState([])
  const [packages, setPackages] = useState([])
  const [payHistory, setPayHistory] = useState([])
  const [creditHistory, setCreditHistory] = useState([])
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState(null)
  const [faqOpen, setFaqOpen] = useState(false)
  const [invoice, setInvoice] = useState(null)        // null=closed, 'loading', or data object
  const [invoiceError, setInvoiceError] = useState('')
  const [showPrintBtn, setShowPrintBtn] = useState(false)

  useEffect(() => {
    Promise.all([
      apiFetch('/payment/plans').catch(()=>null),
      apiFetch('/credits/packages').catch(()=>null),
      apiFetch('/payment/history').catch(()=>null),
      apiFetch('/account').catch(()=>null),
      // Fetch credit purchase history — try multiple endpoint patterns
      apiFetch('/credits/balance').catch(()=>null),
    ]).then(([pRes, pkgRes, histRes, accRes, creditRes]) => {
      setPlans(pRes?.plans?.length?pRes.plans:FALLBACK_PLANS)
      setPackages(pkgRes?.packages?.length?pkgRes.packages:FALLBACK_PACKAGES)
      setPayHistory(histRes?.payments||[])
      const u = accRes?.user||accRes||null
      setAccount(u)
      // credit history: try various shapes
      // /credits/balance returns { credits, transactions: [...] }
      const ch = creditRes?.transactions || []
      setCreditHistory(ch)
      // Also sync balance from this response if fresher
      if (creditRes?.credits != null) {
        setAccount(prev => prev ? {...prev, credits: creditRes.credits} : prev)
      }
    }).catch(e=>toast(e.message,'error')).finally(()=>setLoading(false))
  }, [])

  const currentPlan = account?.plan||user?.plan||'free'
  const planIdx = id => plans.findIndex(p=>p.id===id)

  const startPayment = async (planId) => {
    if (typeof Razorpay==='undefined') return toast('Payment gateway not loaded. Please refresh.','error')
    setPaying(planId)
    try {
      const billing = yearly?'yearly':'monthly'
      const data = await apiFetch('/payment/create-order',{method:'POST',body:JSON.stringify({plan:planId,billing})})
      if(data.error||!data.order_id) throw new Error(data.error||'Could not create order. Please try again.')
      const rzp = new window.Razorpay({
        key:data.key_id,amount:data.amount,currency:data.currency||'INR',name:'BoutiqueAI',
        description:`${planId.charAt(0).toUpperCase()+planId.slice(1)} Plan — ${billing}`,
        image:'/favicon.ico',order_id:data.order_id,
        prefill:{name:data.user_name||account?.name||'',email:data.user_email||account?.email||''},
        theme:{color:'#7C6FFF'},
        modal:{ondismiss:()=>{setPaying(null);toast('Payment cancelled.','info')}},
        handler:async response=>{
          try{const v=await apiFetch('/payment/verify',{method:'POST',body:JSON.stringify({razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature,plan:planId,billing})});if(v.error){toast('Payment received but verification failed. Contact support.','error');return}toast(`🎉 ${v.message||'Plan upgraded successfully!'}`, 'success', 5000);setTimeout(()=>window.location.reload(),2000)}
          catch{toast('Verification error. Contact support if money was deducted.','error',6000)}
        }
      })
      rzp.on('payment.failed',r=>{toast(`Payment failed: ${r.error.description||'Try again.'}`, 'error', 5000)})
      rzp.open()
    }catch(e){toast(e.message,'error')}finally{setPaying(null)}
  }

  const buyCredits = async (packId, credits, priceInr, label) => {
    if (typeof Razorpay==='undefined') return toast('Payment gateway not loaded. Please refresh.','error')
    setPaying(packId)
    try{
      const data=await apiFetch('/credits/purchase',{method:'POST',body:JSON.stringify({pack_id:packId})})
      if(data.error||!data.order_id) throw new Error(data.error||'Could not create order.')
      const rzp=new window.Razorpay({
        key:data.key_id,amount:data.amount,currency:data.currency||'INR',name:'BoutiqueAI',
        description:`${label} — Try-On Credits`,order_id:data.order_id,
        prefill:{name:data.user_name||account?.name||'',email:data.user_email||account?.email||''},
        theme:{color:'#7C6FFF'},
        modal:{ondismiss:()=>{setPaying(null);toast('Payment cancelled.','info')}},
        handler:async response=>{
          try{
            const v=await apiFetch('/credits/verify',{method:'POST',body:JSON.stringify({razorpay_order_id:response.razorpay_order_id,razorpay_payment_id:response.razorpay_payment_id,razorpay_signature:response.razorpay_signature,pack_id:packId})})
            if(v.error){toast('Payment received but top-up failed. Contact support.','error',6000);return}
            toast(`⚡ ${v.message||`${credits} credits added!`}`,'success',5000)
            setTimeout(()=>window.location.reload(),2500)
          }catch{toast('Verification error. Credits will be added automatically.','error',7000)}
        }
      })
      rzp.on('payment.failed',r=>{toast(`Payment failed: ${r.error.description||'Try again.'}`, 'error', 5000)})
      rzp.open()
    }catch(e){toast(e.message,'error')}finally{setPaying(null)}
  }

  const recentCredits = creditHistory.slice(0,5)

  const openInvoice = async (id, type) => {
    setInvoice('loading')
    setInvoiceError('')
    setShowPrintBtn(false)
    try {
      const ep = type === 'credit' ? '/credits/invoice/' : '/payment/invoice/'
      const data = await apiFetch(ep + id)
      if (data.error || !data.invoice_number) {
        setInvoiceError(data.error || 'Could not load invoice.')
        setInvoice('error')
        return
      }
      setInvoice(data)
      setShowPrintBtn(true)
    } catch {
      setInvoiceError('Failed to load invoice. Please try again.')
      setInvoice('error')
    }
  }

  const closeInvoice = () => { setInvoice(null); setInvoiceError(''); setShowPrintBtn(false) }

  const printInvoice = () => {
    if (!invoice || invoice === 'loading' || invoice === 'error') return
    const area = document.getElementById('invoice-print-area')
    if (area) {
      area.innerHTML = renderInvoiceHtml(invoice)
      area.style.display = 'block'
    }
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
          <div style="margin-top:7px"><span class="inv-paid-badge">✓ Paid</span></div>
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
    <Layout title="Billing & Plans" topbarLeft="Billing & Plans">
      <div className="content" style={{maxWidth:1100}}>
        <style>{`
          .status-row{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:22px}
          .status-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px 14px 16px 16px;display:flex;flex-direction:row;align-items:center;gap:14px;box-shadow:var(--sh-sm);overflow:hidden;transition:var(--t)}
          .status-icon-box{width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0}
          .sib-purple{background:rgba(124,111,255,.12)}.sib-teal{background:rgba(20,184,166,.12)}.sib-blue{background:rgba(59,130,246,.12)}.sib-amber{background:rgba(245,158,11,.12)}
          .status-lbl{font-size:12px;font-weight:600;color:var(--text)}
          .status-num{font-size:24px;font-weight:800;font-family:var(--mono);letter-spacing:-.05em;line-height:1;margin-bottom:3px}
          .status-sub{font-size:11.5px;color:var(--text-3)}
          .status-prog{height:4px;background:var(--surface-3);border-radius:4px;margin-top:6px;overflow:hidden}
          .status-prog-fill{height:100%;background:var(--accent);border-radius:4px;transition:width .4s}
          .billing-toggle{display:flex;align-items:center;gap:10px;justify-content:center;margin-bottom:18px}
          .btog-lbl{font-size:13.5px;font-weight:600;color:var(--text-3);transition:var(--t)}
          .btog-lbl.active{color:var(--text)}
          .yearly-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:20px;background:rgba(34,197,94,.1);color:#16a34a;border:1px solid rgba(34,197,94,.25);font-size:10.5px;font-weight:700;margin-left:4px}
          .sec-lbl{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);margin-bottom:12px}
          .plans-grid-p{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px;padding-top:14px}
          .plan-card-p{background:var(--surface);border:1.5px solid var(--border);border-radius:16px;padding:18px 16px;position:relative;display:flex;flex-direction:column;gap:0;transition:all .2s}
          .plan-card-p:hover{box-shadow:var(--sh);transform:translateY(-2px)}
          .plan-card-p.popular{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-dim)}
          .plan-card-p.current{border-color:var(--green);box-shadow:0 0 0 3px var(--green-dim)}
          .plan-pill-wrap{position:absolute;top:-11px;right:16px;margin:0}
          .plan-pill-popular{background:var(--accent);color:#fff;font-size:10px;font-weight:700;padding:3px 12px;border-radius:20px;display:inline-block;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap;box-shadow:0 2px 8px rgba(124,111,255,.28)}
          .plan-pill-current{background:var(--green);color:#fff;font-size:10px;font-weight:700;padding:3px 12px;border-radius:20px;display:inline-block;white-space:nowrap;box-shadow:0 2px 8px rgba(34,197,94,.22)}
          .plan-name{font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:.09em;color:var(--text-3);margin-bottom:4px}
          .plan-price{font-size:27px;font-weight:800;letter-spacing:-.05em;font-family:var(--mono);line-height:1;margin-bottom:1px}
          .plan-price span{font-size:13px;color:var(--text-2);font-weight:500}
          .plan-save{font-size:12px;color:var(--green);font-weight:600;height:18px;margin-bottom:10px}
          .plan-credits-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:20px;font-size:11.5px;font-weight:700;margin-bottom:14px}
          .plan-divider{height:1px;background:var(--border);margin-bottom:14px}
          .plan-core{flex:1}
          .plan-feat{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;color:var(--text-2);margin-bottom:7px}
          .plan-feat-check{color:var(--green);font-weight:700;flex-shrink:0}
          .plan-more{display:none;flex-direction:column;gap:7px}.plan-more.open{display:flex}
          .plan-more-btn{background:none;border:none;font-size:12px;color:var(--accent);cursor:pointer;font-family:var(--font);margin-top:4px;margin-bottom:8px;padding:0;text-align:left}
          .plan-action{margin-top:auto;padding-top:14px}
          .btn-gradient-p{display:flex;align-items:center;justify-content:center;width:100%;padding:11px;border-radius:10px;font-size:13.5px;font-weight:700;cursor:pointer;border:none;font-family:var(--font);background:linear-gradient(135deg,var(--accent),var(--accent-3));color:#fff;transition:var(--t)}
          .btn-gradient-p:hover{transform:translateY(-1px);box-shadow:0 6px 20px rgba(124,111,255,.3)}
          .btn-gradient-p:disabled{opacity:.6;pointer-events:none}
          .htabs{display:flex;gap:2px;background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:3px;width:fit-content;margin-bottom:18px}
          .htab{padding:6px 16px;border-radius:8px;font-size:12.5px;font-weight:600;color:var(--text-3);cursor:pointer;transition:var(--t);border:none;background:none;font-family:var(--font)}
          .htab.active{background:var(--surface);color:var(--text);box-shadow:0 1px 4px rgba(0,0,0,.1)}
          .bal-card{background:var(--surface-2);border:1px solid var(--border);border-radius:16px;padding:20px 22px;display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:18px;flex-wrap:wrap}
          .bal-num{font-size:27px;font-weight:800;font-family:var(--mono);letter-spacing:-.05em;line-height:1}
          .bal-lbl{font-size:12px;color:var(--text-3)}
          .qcost-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;justify-content:flex-end}
          .qcost-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:20px;font-size:11px;font-weight:600;background:var(--surface);border:1px solid var(--border-md);color:var(--text-2)}
          .credit-grid-p{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:20px}
          .credit-pack-p{background:var(--surface);border:1.5px solid var(--border);border-radius:16px;padding:22px 18px;display:flex;flex-direction:column;gap:6px;position:relative;transition:all .2s}
          .credit-pack-p:hover{box-shadow:var(--sh);transform:translateY(-1px)}
          .credit-pack-p.best{border-color:var(--accent)}
          .credit-pack-badge{position:absolute;top:-10px;right:14px;background:var(--accent);color:#fff;font-size:10px;font-weight:700;padding:2px 10px;border-radius:20px;text-transform:uppercase}
          .pack-amount{font-size:27px;font-weight:800;font-family:var(--mono);letter-spacing:-.05em;line-height:1;color:var(--accent);margin-bottom:2px}
          .pack-lbl{font-size:12px;color:var(--text-3);margin-top:-2px}
          .pack-price{font-size:18px;font-weight:800;font-family:var(--mono);color:var(--text);margin-bottom:1px}
          .pack-ppc{font-size:12px;color:var(--text-3)}
          .pack-perks{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
          .pack-perk{font-size:11px;color:var(--text-2);display:flex;align-items:center;gap:3px}
          .pack-perk::before{content:'✓';color:var(--green);font-weight:700}
          .sub-tabs{display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:16px}
          .sub-tab{padding:8px 16px;font-size:12.5px;font-weight:600;color:var(--text-3);cursor:pointer;border-bottom:2px solid transparent;background:none;border-top:none;border-left:none;border-right:none;font-family:var(--font);transition:var(--t);margin-bottom:-1px}
          .sub-tab.active{color:var(--accent);border-bottom-color:var(--accent)}
          .empty-row{padding:24px;text-align:center;color:var(--text-3);font-size:13.5px}
          .btn-inv{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:4px 10px;border-radius:8px;cursor:pointer;transition:var(--t);background:var(--surface-2);color:var(--text-2);border:1px solid var(--border-md);font-family:var(--font)}
          .btn-inv:hover{background:var(--accent-dim);color:var(--accent);border-color:var(--accent)}
          .inv-brand{font-size:20px;font-weight:800;color:var(--accent);letter-spacing:-.03em}
          .inv-brand span{color:var(--text-3);font-weight:400}
          .inv-meta{text-align:right}
          .inv-meta-tag{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--text-3);margin-bottom:4px}
          .inv-meta-num{font-family:var(--mono);font-size:14px;font-weight:700;color:var(--text);margin-bottom:2px}
          .inv-meta-date{font-size:11.5px;color:var(--text-3)}
          .inv-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:22px}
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
          @keyframes spin{to{transform:rotate(360deg)}}
          @media print{body>*:not(#invoice-print-area){display:none!important}#invoice-print-area{display:block!important;font-family:'Plus Jakarta Sans',Arial,sans-serif;padding:40px 48px}}
          .cr-act-row{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--border)}
          .cr-act-row:last-child{border-bottom:none}
          .cr-act-row:hover{background:var(--surface-2)}
          @media(max-width:1050px){.plans-grid-p{grid-template-columns:1fr 1fr}.status-row{grid-template-columns:1fr 1fr}}
          @media(max-width:640px){
            .plans-grid-p,.credit-grid-p{grid-template-columns:1fr}
            .status-row{grid-template-columns:1fr 1fr}

            /* Plan cards — centre content, keep features left-aligned */
            .plan-card-p{padding:20px 18px;align-items:center;text-align:center}
            .plan-name{text-align:center;width:100%}
            .plan-price{text-align:center;width:100%}
            .plan-save{text-align:center;width:100%}
            .plan-credits-chip{align-self:center}
            .plan-divider{width:100%}
            .plan-core{text-align:left;width:100%}
            .plan-more-btn{text-align:left}
            .plan-action{width:100%}

            /* Credit packs — centre all content */
            .credit-pack-p{padding:20px 16px;align-items:center;text-align:center}
            .pack-amount{text-align:center;width:100%}
            .pack-lbl{text-align:center}
            .pack-price{text-align:center}
            .pack-ppc{text-align:center}
            .pack-perks{justify-content:center;flex-wrap:wrap}

            /* Balance card quality chips — centre on mobile */
            .bal-card{flex-direction:column;align-items:flex-start;gap:12px}
            .qcost-row{justify-content:center;width:100%}
          }
        `}</style>

        {/* Page header */}
        <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:16,marginBottom:22,flexWrap:'wrap'}}>
          <div>
            <h1 style={{fontSize:22,fontWeight:800,letterSpacing:'-.04em',marginBottom:4}}>Billing &amp; Plans</h1>
            <p style={{fontSize:13,color:'var(--text-2)'}}>Manage your subscription, buy credits, and view invoices.</p>
          </div>
          <a href="/account" onClick={e=>{e.preventDefault();window.location.href='/account'}} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'7px 14px',borderRadius:9,border:'1px solid var(--border-md)',background:'var(--surface-2)',fontSize:'12.5px',fontWeight:600,color:'var(--text-2)',cursor:'pointer',textDecoration:'none',marginTop:4}}>⚙️ Account Settings</a>
        </div>

        {/* Status row */}
        <div className="status-row">
          <div className="status-card">
            <div className="status-icon-box sib-purple">🏷️</div>
            <div style={{flex:1}}>
              <div className="status-lbl">Current Plan</div>
              <div style={{marginTop:4}}><span className="badge badge-accent">{PLAN_LABELS[currentPlan]||currentPlan}</span></div>
              <div className="status-sub" style={{marginTop:4}}>{account?.plan_billing==='yearly'?'Annual':'Monthly'}</div>
            </div>
          </div>
          <div className="status-card">
            <div className="status-icon-box sib-teal">⚡</div>
            <div style={{flex:1}}>
              <div className="status-lbl">Credits</div>
              <div className="status-num">{loading?'—':(account?.credits||0).toLocaleString('en-IN')}</div>
              <div className="status-sub">available</div>
            </div>
          </div>
          <div className="status-card">
            <div className="status-icon-box sib-blue">🤖</div>
            <div style={{flex:1}}>
              <div className="status-lbl">Agents</div>
              <div className="status-num">{loading?'—':<>{account?.agents_count||0}<span style={{fontSize:14,color:'var(--text-3)',fontWeight:500}}> / <span>{account?.agents_cap===9999||!account?.agents_cap?'∞':account.agents_cap}</span></span></>}</div>
              {account?.agents_cap&&account.agents_cap!==9999&&<div className="status-prog"><div className="status-prog-fill" style={{width:Math.min(100,(account.agents_count||0)/(account.agents_cap||1)*100)+'%'}}/></div>}
              <div className="status-sub">Unlimited</div>
            </div>
          </div>
          <div className="status-card">
            <div className="status-icon-box sib-amber">📅</div>
            <div style={{flex:1}}>
              <div className="status-lbl">Renews / Expires</div>
              <div style={{fontSize:14,fontWeight:700,color:'var(--text)',marginTop:4}}>{account?.expires_at?fmtDate(account.expires_at):'—'}</div>
              <div className="status-sub">{account?.plan_billing==='yearly'?'Yearly plan':'Monthly plan'}</div>
            </div>
          </div>
        </div>

        {/* Billing toggle */}
        <div className="billing-toggle">
          <span className={`btog-lbl${!yearly?' active':''}`}>Monthly</span>
          <div style={{position:'relative',width:44,height:24,flexShrink:0}} onClick={()=>setYearly(y=>!y)}>
            <div style={{position:'absolute',inset:0,background:yearly?'var(--accent)':'var(--border-md)',borderRadius:12,cursor:'pointer',transition:'background .2s'}}>
              <div style={{position:'absolute',top:3,left:yearly?23:3,width:18,height:18,borderRadius:9,background:'#fff',transition:'left .2s',boxShadow:'0 1px 3px rgba(0,0,0,.3)'}}/>
            </div>
          </div>
          <span className={`btog-lbl${yearly?' active':''}`}>Yearly <span className="yearly-badge">Save 10%</span></span>
        </div>

        {/* Plans */}
        <div className="sec-lbl">Choose Your Plan</div>
        <div className="plans-grid-p">
          {loading
            ?[0,1,2,3].map(i=><div key={i} className="skel" style={{height:360,borderRadius:20,opacity:1-i*.15}}/>)
            :plans.map(plan=>(
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrent={plan.id===currentPlan}
                isUpgrade={planIdx(plan.id)>planIdx(currentPlan)}
                yearly={yearly}
                paying={paying}
                onPay={startPayment}
              />
            ))
          }
        </div>

        {/* Credits / History tabs */}
        <div id="credits-section"/>
        <div className="htabs">
          <button className={`htab${tab==='credits'?' active':''}`} onClick={()=>setTab('credits')}>⚡ Credits</button>
          <button className={`htab${tab==='history'?' active':''}`} onClick={()=>setTab('history')}>🧾 History</button>
        </div>

        {/* CREDITS TAB */}
        {tab==='credits'&&(
          <div>
            <div className="bal-card">
              <div>
                <div className="status-lbl" style={{marginBottom:4}}>⚡ Credit Balance</div>
                <div className="bal-num">{loading?'—':(account?.credits||0).toLocaleString('en-IN')}</div>
                <div className="bal-lbl">credits available</div>
              </div>
              <div style={{textAlign:'right'}}>
                <div className="qcost-row">
                  <span className="qcost-chip">🟢 Standard = <strong>1</strong></span>
                  <span className="qcost-chip">🟡 Balanced = <strong>2</strong></span>
                  <span className="qcost-chip">🔴 Premium = <strong>3</strong></span>
                </div>
                <div style={{fontSize:11,color:'var(--text-3)',marginTop:5}}>credits per try-on · top-up packs never expire</div>
              </div>
            </div>
            <div className="sec-lbl">Top Up Credits</div>
            <div className="credit-grid-p">
              {loading?[0,1,2].map(i=><div key={i} className="skel" style={{height:220,borderRadius:16,opacity:1-i*.15}}/>):
              packages.map(p=>(
                <div key={p.id} className={`credit-pack-p${p.tag==='Best Value'?' best':''}`}>
                  {p.tag&&<div className="credit-pack-badge">{p.tag}</div>}
                  <div className="pack-amount">{(p.credits||0).toLocaleString('en-IN')}</div>
                  <div className="pack-lbl">credits</div>
                  <div className="pack-price">₹{(p.price_inr||0).toLocaleString('en-IN')}</div>
                  <div className="pack-ppc">{p.price_per_credit||''}/credit</div>
                  <div className="pack-perks"><span className="pack-perk">Never expires</span><span className="pack-perk">All quality tiers</span></div>
                  <div style={{marginTop:'auto',paddingTop:12}}><button className="btn-gradient-p" disabled={paying===p.id} onClick={()=>buyCredits(p.id,p.credits,p.price_inr,p.label||`${p.credits} Credits`)}>{paying===p.id?'Processing…':`Buy ${(p.credits||0).toLocaleString('en-IN')} Credits`}</button></div>
                </div>
              ))}
            </div>

            {/* Recent credit activity */}
            <div className="card">
              <div className="card-header">
                <div className="card-title"><span className="card-icon">📋</span>Recent Credit Activity</div>
                <button className="btn-ghost btn-sm" style={{fontSize:12}} onClick={()=>{setTab('history');setSubTab('credit')}}>View all →</button>
              </div>
              {loading
                ?<div className="card-body"><div className="skel" style={{height:120,borderRadius:10}}/></div>
                :recentCredits.length===0
                  ?<div className="card-body"><div className="empty-row">No credit purchases yet.</div></div>
                  :<div>
                    {recentCredits.map((item,i)=>{
                      const { label, color } = fmtCreditType(item)
                      return (
                        <div key={i} className="cr-act-row">
                          <div>
                            <div style={{fontSize:13,fontWeight:700,marginBottom:2}}>{item.label||item.pack_id||'Credit purchase'}</div>
                            <div style={{fontSize:11,color:'var(--text-3)'}}>{fmtDate(item.completed_at||item.created_at)}</div>
                          </div>
                          <div style={{display:'flex',alignItems:'center',gap:10}}>
                            <div style={{textAlign:'right'}}>
                              <div style={{fontFamily:'var(--mono)',fontWeight:800,fontSize:17,color:'var(--accent)'}}>{label}</div>
                              {item.price_inr!=null&&<div style={{fontSize:'11.5px',color:'var(--text-3)'}}>₹{Number(item.price_inr).toLocaleString('en-IN')}</div>}
                            </div>
                            <button className="btn-inv" onClick={()=>openInvoice(item._id,'credit')}>🧾</button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
              }
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {tab==='history'&&(
          <div>
            <div className="sub-tabs">
              <button className={`sub-tab${subTab==='plan'?' active':''}`} onClick={()=>setSubTab('plan')}>Plan Payments</button>
              <button className={`sub-tab${subTab==='credit'?' active':''}`} onClick={()=>setSubTab('credit')}>Credit Purchases</button>
            </div>
            {subTab==='plan'&&(
              <div className="card">
                <div className="card-body">
                  {payHistory.length===0?<div className="empty-row">No plan payments yet.</div>:(
                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                      <thead><tr>{['Date','Plan','Amount','Status'].map(h=><th key={h} style={{textAlign:'left',padding:'8px 14px',fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.07em',color:'var(--text-3)',borderBottom:'1px solid var(--border)'}}>{h}</th>)}</tr></thead>
                      <tbody>{payHistory.map((h,i)=>(
                        <tr key={i}>
                          <td style={{padding:'11px 14px',color:'var(--text-3)',fontSize:'11.5px'}}>{fmtDate(h.paid_at||h.created_at)}</td>
                          <td style={{padding:'11px 14px',fontWeight:600}}>
                            <div style={{display:'flex',alignItems:'center',gap:7}}>
                              <span style={{display:'inline-flex',alignItems:'center',fontSize:'11.5px',fontWeight:700,padding:'3px 9px',borderRadius:20,background:'var(--accent-dim)',color:'var(--accent)'}}>{h.plan_name||h.plan||'—'}</span>
                              {h.billing&&<span style={{fontSize:11,color:'var(--text-3)',textTransform:'capitalize'}}>{h.billing}</span>}
                            </div>
                          </td>
                          <td style={{padding:'11px 14px',fontFamily:'var(--mono)',fontWeight:700}}>₹{(h.amount_inr||h.amount||0).toLocaleString('en-IN')}</td>
                          <td style={{padding:'11px 14px'}}>
                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                              <span style={{fontSize:'10.5px',fontWeight:700,textTransform:'uppercase',letterSpacing:'.06em',padding:'2px 7px',borderRadius:20,background:'rgba(74,222,128,.12)',color:'#16a34a'}}>{h.status||'paid'}</span>
                              <button className="btn-inv" onClick={()=>openInvoice(h._id,'plan')}>🧾</button>
                            </div>
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
            {subTab==='credit'&&(
              <div className="card">
                {creditHistory.length===0
                  ?<div className="card-body"><div className="empty-row">No credit purchases yet.</div></div>
                  :<div>
                    {creditHistory.map((item,i)=>{
                      const { label } = fmtCreditType(item)
                      return (
                        <div key={i} className="cr-act-row">
                          <div>
                            <div style={{fontSize:13,fontWeight:700,marginBottom:2}}>{item.label||item.pack_id||'Credit purchase'}</div>
                            <div style={{fontSize:11,color:'var(--text-3)'}}>{fmtDate(item.completed_at||item.created_at)}</div>
                          </div>
                          <div style={{display:'flex',alignItems:'center',gap:10}}>
                            <div style={{textAlign:'right'}}>
                              <div style={{fontFamily:'var(--mono)',fontWeight:800,fontSize:17,color:'var(--accent)'}}>{label}</div>
                              {item.price_inr!=null&&<div style={{fontSize:'11.5px',color:'var(--text-3)'}}>₹{Number(item.price_inr).toLocaleString('en-IN')}</div>}
                            </div>
                            <button className="btn-inv" onClick={()=>openInvoice(item._id,'credit')}>🧾</button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                }
              </div>
            )}
          </div>
        )}

        {/* FAQ */}
        <div style={{height:24}}/>
        <div className="card">
          <div className="card-header" style={{cursor:'pointer'}} onClick={()=>setFaqOpen(o=>!o)}>
            <div className="card-title"><span className="card-icon">❓</span>FAQ</div>
            <span style={{fontSize:12,color:'var(--text-3)'}}>{faqOpen?'Hide ▴':'Show ▾'}</span>
          </div>
          {faqOpen&&(
            <div className="card-body" style={{display:'flex',flexDirection:'column',gap:14}}>
              {[['What happens when I run out of credits?','Try-on requests pause until you top up or renew. Top-up packs never expire and carry over indefinitely.'],['When do plan credits expire?','Plan credits expire at the end of your billing period. Credits bought separately never expire.'],['Is payment secure?','All payments go through Razorpay (PCI-DSS compliant). We never store card details. UPI, cards, net banking, and wallets supported.'],['Can I upgrade or downgrade?','Upgrades take effect immediately. For downgrades or cancellations contact support — we\'ll sort it out right away.']].map(([q,a],i)=>(
                <div key={i}><div style={{fontSize:13,fontWeight:700,marginBottom:3}}>{q}</div><div style={{fontSize:'12.5px',color:'var(--text-2)',lineHeight:1.65}}>{a}</div>{i<3&&<div style={{height:1,background:'var(--border)',margin:'12px 0 0'}}/>}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    {/* ─── Invoice Modal ─── */}
    {invoice && (
      <div onClick={e=>e.target===e.currentTarget&&closeInvoice()} style={{position:'fixed',inset:0,zIndex:9998,background:'rgba(0,0,0,.6)',display:'flex',alignItems:'flex-start',justifyContent:'center',overflow:'auto',padding:'24px 16px'}}>
        <div style={{background:'var(--surface)',borderRadius:16,width:'100%',maxWidth:660,boxShadow:'0 20px 60px rgba(0,0,0,.3)',position:'relative',margin:'auto'}}>
          {/* Toolbar */}
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 22px',borderBottom:'1px solid var(--border)',gap:10}}>
            <div style={{fontSize:'13.5px',fontWeight:700,color:'var(--text)'}}>🧾 Invoice</div>
            <div style={{display:'flex',gap:8,alignItems:'center'}}>
              {showPrintBtn&&<button onClick={printInvoice} style={{display:'inline-flex',alignItems:'center',gap:5,padding:'6px 12px',borderRadius:8,background:'var(--accent)',color:'#fff',fontSize:12,fontWeight:700,border:'none',cursor:'pointer',fontFamily:'var(--font)'}}>🖨️ Print / PDF</button>}
              <button onClick={closeInvoice} style={{display:'inline-flex',alignItems:'center',gap:4,padding:'6px 12px',borderRadius:8,background:'var(--surface-3)',color:'var(--text-2)',fontSize:12,fontWeight:600,border:'1px solid var(--border-md)',cursor:'pointer',fontFamily:'var(--font)'}}>✕ Close</button>
            </div>
          </div>
          {/* Content */}
          <div style={{padding:'30px 34px'}}>
            {invoice==='loading'&&(
              <div style={{textAlign:'center',padding:'44px 24px',color:'var(--text-3)',fontSize:13}}>
                <div style={{width:32,height:32,border:'3px solid var(--border-md)',borderTopColor:'var(--accent)',borderRadius:'50%',animation:'spin .8s linear infinite',margin:'0 auto 12px'}}/>
                Loading invoice…
              </div>
            )}
            {invoice==='error'&&<div style={{textAlign:'center',padding:'44px 24px',color:'var(--text-3)',fontSize:13}}>⚠️ {invoiceError}</div>}
            {invoice&&invoice!=='loading'&&invoice!=='error'&&(
              <div dangerouslySetInnerHTML={{__html: renderInvoiceHtml(invoice)}}/>
            )}
          </div>
        </div>
      </div>
    )}
    {/* Hidden print area */}
    <div id="invoice-print-area" style={{display:'none'}}/>
    </Layout>
  )
}
