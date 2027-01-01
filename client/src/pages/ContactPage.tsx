import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  COMPANY_INFO,
  DEPARTMENT_DESKS,
  buildWhatsAppLink,
} from '../data/siteData';
import { api } from '../services/api';
import { RFQModal } from '../components/common/RFQModal';

export function ContactPage() {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Product Quotation Request');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<{
    reference: string;
    emailStatus: string;
    whatsappDirectLink?: string;
  } | null>(null);
  const [rfqOpen, setRfqOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitContact({
        name,
        company,
        email,
        phone,
        subject,
        message,
      });
      setSubmitted(res.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the server. Please message us directly on WhatsApp (+91 9867304316) or email sales@lotustubes.com.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setError('');
    setName('');
    setCompany('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <>
      <section className="lt-hero">
        <video
          className="lt-hero-media"
          src="/assets/v3/5.mp4"
          poster="/assets/v3/5start.jpg"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
        <div className="lt-hero-scrim" aria-hidden="true" />
        <div className="lt-container lt-hero-content">
          <div className="lt-eyebrow lt-eyebrow--light">
            Mumbai Sourcing Desk · Direct Touchpoints
          </div>
          <h1 className="lt-hero-title">Contact Us</h1>
          <p className="lt-hero-sub">
            Reach {COMPANY_INFO.brandName} ({COMPANY_INFO.legalName}) in Girgaon, Mumbai for product quotations, BOQ reviews, custom drawing enquiries, and documentation confirmation.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '30px' }}>
            <button type="button" onClick={() => setRfqOpen(true)} className="lt-btn lt-btn--pink">
              <span>Launch Structured RFQ</span>
              <ArrowUpRight size={14} />
            </button>
            <a
              href={buildWhatsAppLink(
                'Hello Lotus Tubes, I am reaching out from the Contact Us page regarding stainless steel sanitary products.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="lt-btn lt-btn--ghost-light"
            >
              WhatsApp Priority Desk
            </a>
          </div>
        </div>
      </section>

      {/* Main Split: Details + Form */}
      <section id="enquiry" style={{ padding: '76px 0', background: '#ffffff' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
              gap: 'clamp(36px, 5vw, 72px)',
              alignItems: 'start',
            }}
          >
            {/* Left Info */}
            <div>
              <div className="lt-eyebrow" style={{ marginBottom: '14px' }}>
                Registered Office
              </div>
              <h2 className="lt-display" style={{ fontSize: 'clamp(40px, 4.6vw, 62px)', color: '#071321', marginBottom: '16px' }}>
                Reach Our Supply Desk
              </h2>
              <p style={{ fontSize: '15px', lineHeight: 1.68, color: '#526071', margin: '0 0 28px' }}>
                Share required dimensions, material grade (SS 304 / SS 316L), surface finish, quantities, and delivery destination. We confirm availability, documentation, and pricing against every enquiry.
              </p>

              <div style={{ borderTop: '2px solid #071321' }}>
                {[
                  {
                    icon: MapPin,
                    label: 'Office Address',
                    content: <span>{COMPANY_INFO.address}</span>,
                  },
                  {
                    icon: Phone,
                    label: 'Direct Phone & WhatsApp',
                    content: (
                      <a
                        href={`tel:${COMPANY_INFO.primaryPhone.replace(/\s+/g, '')}`}
                        style={{ color: '#071321', textDecoration: 'none', fontWeight: 700 }}
                      >
                        {COMPANY_INFO.primaryPhone}
                      </a>
                    ),
                  },
                  {
                    icon: Mail,
                    label: 'Sales Email',
                    content: (
                      <a
                        href={`mailto:${COMPANY_INFO.primaryEmail}`}
                        style={{ color: '#071321', textDecoration: 'none', fontWeight: 700 }}
                      >
                        {COMPANY_INFO.primaryEmail}
                      </a>
                    ),
                  },
                  {
                    icon: Clock,
                    label: 'Business Hours',
                    content: <span>{COMPANY_INFO.businessHours}</span>,
                  },
                  {
                    icon: ShieldCheck,
                    label: 'Registrations',
                    content: (
                      <span>
                        GSTIN: <strong style={{ color: '#071321' }}>{COMPANY_INFO.gstin}</strong> · IEC:{' '}
                        <strong style={{ color: '#071321' }}>{COMPANY_INFO.iec}</strong>
                      </span>
                    ),
                  },
                ].map(({ icon: Icon, label, content }) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      gap: '16px',
                      padding: '18px 0',
                      borderBottom: '1px solid #dce1e7',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        background: '#f5f6f8',
                        border: '1px solid #dce1e7',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#d60061',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} />
                    </div>
                    <div>
                      <div style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#526071', marginBottom: '4px' }}>
                        {label}
                      </div>
                      <div style={{ fontSize: '14.5px', lineHeight: 1.55, color: '#334155' }}>
                        {content}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Form */}
            <div style={{ background: '#f5f6f8', border: '1px solid #dce1e7', padding: 'clamp(24px, 4vw, 40px)' }}>
              <div className="lt-eyebrow" style={{ marginBottom: '10px' }}>
                Direct Message
              </div>
              <h3 className="lt-display" style={{ fontSize: '38px', color: '#071321', marginBottom: '22px' }}>
                Send an Enquiry
              </h3>

              {submitted ? (
                <div style={{ background: '#ffffff', border: '1px solid #dce1e7', padding: '32px', textAlign: 'center' }}>
                  <CheckCircle2 size={44} style={{ color: '#059669', margin: '0 auto 14px' }} />
                  <h4 className="lt-display" style={{ fontSize: '34px', color: '#071321' }}>
                    Message Received
                  </h4>
                  <p style={{ fontSize: '14px', color: '#526071', lineHeight: 1.6, margin: '10px 0 18px' }}>
                    Query Reference: <strong style={{ color: '#071321' }}>{submitted.reference}</strong>.
                    {submitted.emailStatus === 'not_configured'
                      ? ' Your enquiry is saved in our backend desk; email notifications can be activated once Resend credentials are configured.'
                      : ' Your enquiry has been saved and dispatched for team review.'}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
                    <a
                      href={
                        submitted.whatsappDirectLink ||
                        buildWhatsAppLink(`Hello Lotus Tubes, my contact reference is ${submitted.reference}.`)
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lt-btn lt-btn--pink"
                    >
                      <span>Follow Up on WhatsApp</span>
                      <ArrowUpRight size={14} />
                    </a>
                    <button type="button" onClick={resetForm} className="lt-btn lt-btn--ghost-dark">
                      New Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
                  {error && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        padding: '12px 14px',
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#991b1b',
                        fontSize: '13px',
                      }}
                    >
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{error}</span>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                    <div>
                      <label htmlFor="c-name" className="lt-field-label">Full Name *</label>
                      <input id="c-name" className="lt-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
                    </div>
                    <div>
                      <label htmlFor="c-company" className="lt-field-label">Company</label>
                      <input id="c-company" className="lt-input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Organisation" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                    <div>
                      <label htmlFor="c-email" className="lt-field-label">Email Address *</label>
                      <input id="c-email" type="email" className="lt-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" />
                    </div>
                    <div>
                      <label htmlFor="c-phone" className="lt-field-label">Phone / WhatsApp *</label>
                      <input id="c-phone" type="tel" className="lt-input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98XXXXXXXX" />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="c-subject" className="lt-field-label">Inquiry Subject</label>
                    <select id="c-subject" className="lt-select" value={subject} onChange={(e) => setSubject(e.target.value)}>
                      <option value="Product Quotation Request">Product Quotation Request</option>
                      <option value="Technical Specification / MTC Query">Technical Specification / MTC Query</option>
                      <option value="Custom Drawing / Spool Enquiry">Custom Drawing / Spool Enquiry</option>
                      <option value="Export Sourcing Inquiry">Export Sourcing Inquiry</option>
                      <option value="Vendor Registration">Vendor Registration / Supply Partner</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="c-message" className="lt-field-label">Requirements &amp; Quantities *</label>
                    <textarea
                      id="c-message"
                      className="lt-textarea"
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Specify grades, OD/DN sizes, finish, quantities, and delivery city..."
                    />
                  </div>

                  <button type="submit" disabled={submitting} className="lt-btn lt-btn--pink" style={{ width: '100%' }}>
                    <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
                    <ArrowUpRight size={14} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Leadership & Department Desks (Typographic Architectural Cards — uses zero external images) */}
      <section style={{ padding: '76px 0 92px', background: '#071321', color: '#ffffff' }}>
        <div className="lt-container">
          <div style={{ maxWidth: '640px', marginBottom: '42px' }}>
            <div className="lt-eyebrow lt-eyebrow--light" style={{ marginBottom: '12px' }}>
              Leadership &amp; Department Desks
            </div>
            <h2 className="lt-display" style={{ fontSize: 'clamp(40px, 4.8vw, 64px)', color: '#ffffff' }}>
              Direct Routing by Function
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
            {DEPARTMENT_DESKS.map((desk) => (
              <article
                key={desk.id}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(197,205,212,0.18)',
                  padding: '28px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '22px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <span
                      style={{
                        width: 44,
                        height: 44,
                        background: desk.id === 'leadership' ? '#d60061' : '#123e82',
                        color: '#ffffff',
                        fontFamily: "'LotusBebas', 'Barlow Condensed', sans-serif",
                        fontSize: '22px',
                        letterSpacing: '0.04em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {desk.initials}
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.18em', color: '#c5cdd4', fontVariantNumeric: 'tabular-nums' }}>
                      {desk.code}
                    </span>
                  </div>

                  <div style={{ fontSize: '10.5px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#ef1976', marginBottom: '6px' }}>
                    {desk.department}
                  </div>
                  <h3 className="lt-display" style={{ fontSize: '30px', color: '#ffffff', marginBottom: '4px' }}>
                    {desk.name}
                  </h3>
                  <div style={{ fontSize: '12.5px', color: '#c5ddf5', marginBottom: '14px' }}>{desk.role}</div>
                  <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.6, color: 'rgba(235,241,249,0.75)' }}>
                    {desk.focus}
                  </p>
                </div>

                <div style={{ paddingTop: '14px', borderTop: '1px solid rgba(197,205,212,0.16)', display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
                  <a
                    href={`mailto:${desk.email}?subject=${encodeURIComponent(`${desk.department} — Lotus Tubes`)}`}
                    style={{ fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#ffffff', textDecoration: 'none' }}
                  >
                    Email Desk →
                  </a>
                  <a
                    href={buildWhatsAppLink(`Hello Lotus Tubes (${desk.department}), I would like assistance.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#ef1976', textDecoration: 'none' }}
                  >
                    WhatsApp
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <RFQModal open={rfqOpen} onClose={() => setRfqOpen(false)} />
    </>
  );
}
