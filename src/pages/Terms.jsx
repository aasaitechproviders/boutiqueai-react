import LegalLayout from '../components/LegalLayout'

const S = ({ title, children }) => (
  <div style={{marginBottom:36}}>
    <h2 style={{fontSize:18,fontWeight:800,letterSpacing:'-.02em',marginBottom:12,color:'var(--text)',paddingBottom:8,borderBottom:'1px solid var(--border)'}}>{title}</h2>
    <div style={{fontSize:14,color:'var(--text-2)',lineHeight:1.8}}>{children}</div>
  </div>
)
const P = ({ children }) => <p style={{marginBottom:12}}>{children}</p>
const Li = ({ children }) => <li style={{marginBottom:6,paddingLeft:4}}>{children}</li>
const Ul = ({ children }) => <ul style={{paddingLeft:20,marginBottom:12,listStyle:'disc'}}>{children}</ul>
const Hl = ({ children }) => <strong style={{color:'var(--text)',fontWeight:700}}>{children}</strong>
const A = ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" style={{color:'var(--accent)',textDecoration:'none',fontWeight:600}}>{children}</a>

const ContactBox = () => (
  <div style={{background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:12,padding:'16px 18px',marginTop:12,fontSize:13.5,lineHeight:2,color:'var(--text-2)'}}>
    <div><Hl>Aasai Tech Providers Private Limited</Hl></div>
    <div>Devapandalam, Kallakurichi, Tamil Nadu, India — 606402</div>
    <div>Phone: <A href="tel:+918939134777">+91 89391 34777</A></div>
    <div>Email: <A href="mailto:support@aasaitech.in">support@aasaitech.in</A></div>
    <div>Website: <A href="https://aasaitech.in">aasaitech.in</A></div>
  </div>
)

export default function Terms() {
  return (
    <LegalLayout title="Terms of Service">
      <style>{`.legal-updated{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:20px;background:var(--green-dim);border:1px solid var(--green-border);color:var(--green);font-size:12px;font-weight:600;margin-bottom:28px}`}</style>
      <div className="legal-updated">✓ Last updated: June 2026</div>

      <S title="1. Who We Are">
        <P>Welcome to <Hl>BoutiqueAI</Hl>, an AI-powered virtual try-on platform for Indian boutique, textile, and jewellery businesses. The platform is operated by <Hl>Aasai Tech Providers Private Limited</Hl>, Devapandalam, Kallakurichi, Tamil Nadu, India — 606402. Website: <A href="https://aasaitech.in">aasaitech.in</A></P>
        <P>By accessing the BoutiqueAI merchant dashboard at <Hl>boutiquesaas.aasaitech.in</Hl>, creating an account, or purchasing any subscription, you ("User") agree to these Terms of Service in full.</P>
      </S>

      <S title="2. Eligibility & Account Registration">
        <P>You must be at least <Hl>18 years of age</Hl> and legally capable of entering into a binding contract under Indian law to use BoutiqueAI as a merchant. By using this service, you confirm you meet these requirements.</P>
        <P>Registration is done exclusively via <Hl>Google OAuth</Hl>. You are responsible for maintaining the security of your Google account and for all activities that occur through your BoutiqueAI merchant account.</P>
      </S>

      <S title="3. Subscription Plans & Billing">
        <P>BoutiqueAI offers Free, Standard, Pro Store, and Business plans. Pricing and features are shown on the Billing & Plans page within your dashboard.</P>
        <Ul>
          <Li><Hl>Billing cycle:</Hl> Paid subscriptions are billed monthly or annually via Razorpay.</Li>
          <Li><Hl>Plan credits:</Hl> Credits included in your plan are allocated each billing period and expire at period end. Unused plan credits do not roll over.</Li>
          <Li><Hl>Top-up credits:</Hl> Additional credits purchased separately never expire and carry over indefinitely.</Li>
          <Li><Hl>No refunds:</Hl> All payments are non-refundable unless required by applicable law. Billing errors must be reported within 7 days of the charge.</Li>
          <Li><Hl>Price changes:</Hl> We will provide 30 days' notice to active subscribers before changing pricing.</Li>
        </Ul>
      </S>

      <S title="4. Credits & Try-On Usage">
        <P>Credits are consumed per successful AI-generated try-on:</P>
        <Ul>
          <Li><Hl>Standard quality:</Hl> 1 credit per try-on</Li>
          <Li><Hl>Balanced quality:</Hl> 2 credits per try-on</Li>
          <Li><Hl>Premium Studio quality:</Hl> 3 credits per try-on</Li>
        </Ul>
        <P>Credits are not consumed if generation fails due to a platform error. When your balance reaches zero, try-on generation pauses until credits are replenished. Your agents and data are preserved.</P>
      </S>

      <S title="5. Photo & AI Processing — Customer Data">
        <P><Hl>This is important.</Hl> When your customers use your AI agent, they upload their photo. As the agent operator, you are responsible for ensuring your customers are informed that:</P>
        <Ul>
          <Li>Their photo is transmitted to and processed by <Hl>Google Gemini</Hl> and <Hl>Microsoft Azure OpenAI</Hl> to generate virtual try-on images.</Li>
          <Li>Their photo is stored securely on <Hl>AWS S3</Hl> servers in the Asia Pacific (Sydney) region.</Li>
          <Li>AI-generated try-on images are <Hl>automatically and permanently deleted after 12 hours</Hl> from generation.</Li>
        </Ul>
        <P>You must obtain proper consent from your customers before enabling the try-on feature.</P>
      </S>

      <S title="6. Data Retention & Automatic Deletion">
        <Ul>
          <Li><Hl>AI-generated try-on images</Hl> — automatically and permanently deleted <Hl>12 hours after generation</Hl>. Customers should save images they wish to keep. We cannot recover deleted images.</Li>
          <Li><Hl>Customer profile photos</Hl> — retained until the customer changes or deletes it. Only one photo per customer is stored at a time.</Li>
          <Li><Hl>Your merchant account data</Hl> — retained while your account is active. Deleted within 30 days of account deletion request.</Li>
          <Li><Hl>Payment records</Hl> — retained for 7 years as required by Indian tax regulations.</Li>
        </Ul>
      </S>

      <S title="7. Acceptable Use">
        <P>You agree NOT to use BoutiqueAI to:</P>
        <Ul>
          <Li>Generate or distribute sexually explicit, harmful, defamatory, or illegal content.</Li>
          <Li>Upload photos of individuals without their explicit consent.</Li>
          <Li>Reverse-engineer, scrape, or attempt to extract our AI models or infrastructure.</Li>
          <Li>Resell or sublicense platform access without written permission from Aasai Tech.</Li>
          <Li>Conduct automated attacks, data harvesting, or abuse rate limits.</Li>
          <Li>Violate any applicable Indian or international law.</Li>
        </Ul>
        <P>We reserve the right to immediately suspend accounts that violate these terms without notice or refund.</P>
      </S>

      <S title="8. AI Accuracy Disclaimer">
        <P>Virtual try-on images are generated by artificial intelligence and are for <Hl>illustrative purposes only</Hl>. Actual product fit, colour, and fabric texture may differ from AI-generated results. We make no guarantees about the accuracy of AI-generated images. Customers should verify sizing and colour details directly with your boutique before purchasing.</P>
      </S>

      <S title="9. Intellectual Property">
        <P>All platform content, design, code, and branding are owned by <Hl>Aasai Tech Providers Private Limited</Hl>. You retain ownership of all content you upload (product images, logos, business names). AI-generated try-on images are provided for use within your boutique business. You may not use them commercially in other contexts without written permission.</P>
      </S>

      <S title="10. Limitation of Liability">
        <P>To the maximum extent permitted by Indian law, Aasai Tech Providers Private Limited's total liability to you for any claims arising from use of BoutiqueAI shall not exceed the amount you paid in subscription fees in the 3 months preceding the claim, and in no case shall exceed <Hl>₹10,000</Hl>.</P>
        <P>We are not liable for indirect, incidental, or consequential damages; loss of profits; data loss; or business interruption arising from use or inability to use the service.</P>
      </S>

      <S title="11. Governing Law & Disputes">
        <P>These Terms are governed by the laws of <Hl>India</Hl>. Any disputes shall be subject to the exclusive jurisdiction of courts in <Hl>Kallakurichi, Tamil Nadu, India</Hl>. Both parties agree to attempt good-faith negotiation before initiating legal proceedings.</P>
      </S>

      <S title="12. Changes to Terms">
        <P>We may update these Terms at any time. We will notify active subscribers via email <Hl>30 days before material changes take effect</Hl>. Continued use of BoutiqueAI after changes constitutes acceptance.</P>
      </S>

      <S title="13. Contact Us">
        <ContactBox/>
      </S>

      <div style={{marginTop:40,paddingTop:20,borderTop:'1px solid var(--border)',fontSize:12,color:'var(--text-3)',textAlign:'center'}}>
        © 2026 Aasai Tech Providers Private Limited, Devapandalam, Kallakurichi, Tamil Nadu, India. All rights reserved.
      </div>
    </LegalLayout>
  )
}
