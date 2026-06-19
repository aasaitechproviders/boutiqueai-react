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
    <div style={{marginTop:4,fontSize:12,color:'var(--text-3)'}}>Response time: within 30 days of receipt</div>
  </div>
)

export default function Privacy() {
  return (
    <LegalLayout title="Privacy Policy">
      <style>{`.legal-updated{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:20px;background:var(--green-dim);border:1px solid var(--green-border);color:var(--green);font-size:12px;font-weight:600;margin-bottom:28px}`}</style>
      <div className="legal-updated">✓ Last updated: June 2026</div>

      <S title="Introduction">
        <P>At <Hl>BoutiqueAI</Hl> (operated by <Hl>Aasai Tech Providers Private Limited</Hl>, Devapandalam, Kallakurichi, Tamil Nadu, India — 606402), we take your privacy seriously. This policy explains what data we collect from boutique owners and operators using the BoutiqueAI merchant dashboard at <Hl>boutiquesaas.aasaitech.in</Hl>, why we collect it, and how it is protected — in compliance with India's <Hl>Digital Personal Data Protection (DPDP) Act, 2023</Hl> and the IT Act, 2000.</P>
      </S>

      <S title="1. Data We Collect">
        <Ul>
          <Li><Hl>Account information</Hl> — your name, email address, and profile picture, received from Google when you sign in via Google OAuth.</Li>
          <Li><Hl>Business information</Hl> — boutique name, agent configuration, brand colors, welcome messages, and logos you upload.</Li>
          <Li><Hl>Payment information</Hl> — subscription plan details and Razorpay transaction IDs. We do not store card numbers or banking credentials — these are handled by Razorpay's PCI-DSS infrastructure.</Li>
          <Li><Hl>GST details</Hl> — GSTIN, business name, address, and state — provided optionally for tax invoice generation.</Li>
          <Li><Hl>Customer try-on data</Hl> — when your customers use your AI agent, their selfies and AI-generated try-on results are temporarily stored in encrypted AWS S3 storage.</Li>
          <Li><Hl>Usage data</Hl> — pages visited, features used, credit consumption, and try-on counts for service operation and improvement.</Li>
        </Ul>
        <P>We do <Hl>not</Hl> collect your physical address, Aadhaar, or payment card details directly.</P>
      </S>

      <S title="2. How We Use Your Data">
        <Ul>
          <Li>To provide and maintain the BoutiqueAI platform and your AI agents.</Li>
          <Li>To process subscription payments and issue GST-compliant tax invoices via Razorpay.</Li>
          <Li>To generate AI-powered virtual try-on images for your customers.</Li>
          <Li>To send transactional emails — payment confirmations, support replies.</Li>
          <Li>To enforce per-customer try-on limits you configure on your agents.</Li>
          <Li>To detect and prevent fraud or platform abuse.</Li>
          <Li>To improve service quality and AI model performance.</Li>
        </Ul>
        <P>We do <Hl>not</Hl> sell, rent, or share your data or your customers' data with third parties for marketing purposes.</P>
      </S>

      <S title="3. Third-Party AI Services">
        <P>Customer photos shared with your agents are processed by the following AI services to generate try-on results:</P>
        <Ul>
          <Li><Hl>Google Gemini</Hl> (Google LLC, USA) — primary AI image generation engine. <A href="https://policies.google.com/privacy">Google Privacy Policy</A></Li>
          <Li><Hl>Microsoft Azure OpenAI</Hl> (Microsoft Corporation, USA) — AI chat and style analysis. <A href="https://privacy.microsoft.com">Microsoft Privacy Policy</A></Li>
        </Ul>
        <P>Images sent to these services are processed transiently for generation only and are <Hl>not</Hl> used to train AI models per their enterprise API data handling agreements.</P>
      </S>

      <S title="4. Data Storage & Security">
        <Ul>
          <Li>Customer photos and generated images are stored on <Hl>AWS S3</Hl> in the Asia Pacific (Sydney) region with private-access controls and encryption at rest.</Li>
          <Li>Account and agent data is stored in <Hl>MongoDB Atlas</Hl> with encryption at rest and in transit (TLS 1.2+).</Li>
          <Li>All data transmission uses HTTPS. Access is restricted to authorised systems only.</Li>
          <Li>Authentication is handled exclusively via Google OAuth — we never store passwords.</Li>
        </Ul>
      </S>

      <S title="5. Data Retention & Automatic Deletion">
        <Ul>
          <Li><Hl>AI-generated try-on images</Hl> — automatically and permanently deleted <Hl>12 hours after generation</Hl>. Your customers should save images they wish to keep.</Li>
          <Li><Hl>Customer profile photos (base images)</Hl> — retained until the customer changes or deletes their photo. Only one photo per customer is kept at a time.</Li>
          <Li><Hl>Your account data</Hl> — retained while your account is active. Permanently deleted within 30 days of account deletion request.</Li>
          <Li><Hl>Payment records</Hl> — retained for 7 years as required by Indian tax regulations.</Li>
          <Li><Hl>Support tickets</Hl> — retained for 2 years.</Li>
        </Ul>
      </S>

      <S title="6. Your Rights (DPDP Act 2023)">
        <P>Under India's Digital Personal Data Protection Act, 2023, you have the right to:</P>
        <Ul>
          <Li><Hl>Access</Hl> — know what personal data we hold about you.</Li>
          <Li><Hl>Correction</Hl> — update or correct your data at any time from Account Settings.</Li>
          <Li><Hl>Erasure</Hl> — request permanent deletion of your account and all associated data.</Li>
          <Li><Hl>Withdraw consent</Hl> — stop using the service and request data deletion.</Li>
          <Li><Hl>Grievance redressal</Hl> — raise a complaint with us or the Data Protection Board of India.</Li>
        </Ul>
        <P>To exercise any of these rights, contact us at <A href="mailto:support@aasaitech.in">support@aasaitech.in</A>. We will respond within 30 days.</P>
      </S>

      <S title="7. Cookies & Local Storage">
        <P>We use minimal browser storage — primarily session authentication tokens. We do <Hl>not</Hl> use advertising cookies, tracking pixels, or share browsing data with advertising networks.</P>
      </S>

      <S title="8. Children's Privacy">
        <P>BoutiqueAI merchant accounts are intended for adults (18+) operating boutique businesses. We do not knowingly collect personal data from children under 13. If you believe a child has provided us with personal data, contact us immediately and we will delete it.</P>
      </S>

      <S title="9. Changes to This Policy">
        <P>We may update this policy to reflect changes in our practices or legal requirements. We will notify registered account holders via email of material changes at least 30 days before they take effect. Continued use constitutes acceptance.</P>
      </S>

      <S title="10. Grievance Officer">
        <P>As required by the IT Act, 2000 and DPDP Act, 2023, our Grievance Officer can be reached at:</P>
        <ContactBox/>
      </S>

      <div style={{marginTop:40,paddingTop:20,borderTop:'1px solid var(--border)',fontSize:12,color:'var(--text-3)',textAlign:'center'}}>
        © 2026 Aasai Tech Providers Private Limited, Devapandalam, Kallakurichi, Tamil Nadu, India. All rights reserved.
      </div>
    </LegalLayout>
  )
}
