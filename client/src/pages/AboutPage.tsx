import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, CheckCircle2, FileCheck2 } from 'lucide-react';
import {
  ASSURANCE_PILLARS,
  COMPANY_INFO,
  HERITAGE_MILESTONES,
  LOCAL_CATEGORIES,
} from '../data/siteData';
import { api } from '../services/api';

export function AboutPage() {
  const [activePillar, setActivePillar] = useState(0);
  const [docName, setDocName] = useState('');
  const [docCompany, setDocCompany] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docType, setDocType] = useState('Mill Test Certificate (MTC) Inquiry');
  const [docRef, setDocRef] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [docError, setDocError] = useState('');
  const [docResult, setDocResult] = useState<string | null>(null);

  const handleDocSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setDocError('');
    setSubmitting(true);
    try {
      const res = await api.submitQualityRequest({
        name: docName,
        company: docCompany,
        email: docEmail,
        phone: docPhone,
        documentType: docType,
        productReference: docRef,
        notes: docNotes,
      });
      setDocResult(res.data.reference);
    } catch (err) {
      setDocError(
        err instanceof Error
          ? err.message
          : 'Could not submit documentation request. Please email sales@lotustubes.com.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* 1. Architectural Hero */}
      <section className="lt-hero">
        <video
          className="lt-hero-media"
          src="/assets/v3/11.mp4"
          poster="/assets/v3/11start.jpg"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
        <div className="lt-hero-scrim" aria-hidden="true" />
        <div className="lt-container lt-hero-content">
          <div className="lt-eyebrow lt-eyebrow--light">
            About Lotus Tubes · {COMPANY_INFO.legalName}
          </div>
          <h1 className="lt-hero-title">
            Precision Supply. Built on Trust.
          </h1>
          <p className="lt-hero-sub">
            Operating from Girgaon, Mumbai, {COMPANY_INFO.brandName} ({COMPANY_INFO.legalName}) supplies SS 304 and SS 316L stainless steel sanitary tubes, fittings, Tri-Clamp components, valves, pumps, gaskets, and drawing-based assemblies for hygienic process industries.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '20px',
              marginTop: '36px',
              paddingTop: '24px',
              borderTop: '1px solid rgba(197, 205, 212, 0.22)',
              maxWidth: '860px',
            }}
          >
            {[
              { value: '1989', label: 'Family Trade Heritage' },
              { value: 'Mumbai', label: 'Girgaon Sourcing Hub' },
              { value: `${LOCAL_CATEGORIES.length} Lines`, label: 'Structured Catalogue' },
              { value: 'SS 304 / 316L', label: 'Sanitary Grade Focus' },
            ].map((item) => (
              <div key={item.label}>
                <div className="lt-display lt-tabular" style={{ fontSize: '36px', color: '#ffffff' }}>
                  {item.value}
                </div>
                <div style={{ fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c5cdd4' }}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Overview & Identifiers */}
      <section style={{ padding: '80px 0', background: '#ffffff' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
              gap: 'clamp(32px, 5vw, 68px)',
              alignItems: 'center',
            }}
          >
            <div>
              <div className="lt-eyebrow" style={{ marginBottom: '14px' }}>
                Sourcing Lineage &amp; Positioning
              </div>
              <h2 className="lt-display" style={{ fontSize: 'clamp(42px, 4.8vw, 68px)', color: '#071321', marginBottom: '20px' }}>
                Hygienic Process Piping Without Guesswork
              </h2>
              <p style={{ fontSize: '15.5px', lineHeight: 1.7, color: '#526071', margin: '0 0 16px' }}>
                Associated with <strong style={{ color: '#071321' }}>{COMPANY_INFO.legalName}</strong> in Girgaon, Mumbai, {COMPANY_INFO.brandName} serves pharmaceutical, biotechnology, dairy, food &amp; beverage, brewery, water purification, data centre cooling, and clean-utility procurement teams.
              </p>
              <p style={{ fontSize: '15.5px', lineHeight: 1.7, color: '#526071', margin: '0 0 28px' }}>
                Instead of treating sanitary stainless steel like commodity hardware, every enquiry confirms alloy grade, surface finish expectations (EP, MP, or BA), connection compatibility, and supporting Mill Test Certificate availability before dispatch.
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: '12px',
                  marginBottom: '28px',
                }}
              >
                {[
                  { label: 'Legal Entity', value: COMPANY_INFO.legalName },
                  { label: 'GSTIN', value: COMPANY_INFO.gstin },
                  { label: 'IEC Code', value: COMPANY_INFO.iec },
                  { label: 'Leadership', value: COMPANY_INFO.leadership },
                ].map((meta) => (
                  <div
                    key={meta.label}
                    style={{
                      padding: '14px 16px',
                      background: '#f5f6f8',
                      border: '1px solid #dce1e7',
                    }}
                  >
                    <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#526071' }}>
                      {meta.label}
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#071321', marginTop: '4px', wordBreak: 'break-all' }}>
                      {meta.value}
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <Link to="/products" className="lt-btn lt-btn--navy">
                  Browse Products
                </Link>
                <Link to="/contact" className="lt-btn lt-btn--ghost-dark">
                  Connect with Mumbai Desk
                </Link>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '14px' }}>
              <div style={{ aspectRatio: '16 / 10', overflow: 'hidden', border: '1px solid #dce1e7', background: '#071321' }}>
                <img
                  src="/assets/v3/5start.jpg"
                  alt="Sanitary stainless steel tubes finish"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ aspectRatio: '4 / 3', overflow: 'hidden', border: '1px solid #dce1e7', background: '#ffffff', padding: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img
                    src="/assets/products/sanitary-butterfly-valve.webp"
                    alt="Sanitary butterfly valve"
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                </div>
                <div style={{ aspectRatio: '4 / 3', overflow: 'hidden', border: '1px solid #dce1e7', background: '#ffffff', padding: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img
                    src="/assets/products/sanitary-elbow-90.webp"
                    alt="Sanitary 90 degree elbow"
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Four Pillars of Operational Discipline */}
      <section style={{ padding: '76px 0', background: '#f5f6f8', borderTop: '1px solid #dce1e7', borderBottom: '1px solid #dce1e7' }}>
        <div className="lt-container">
          <div style={{ maxWidth: '640px', marginBottom: '40px' }}>
            <div className="lt-eyebrow" style={{ marginBottom: '12px' }}>
              Operational Standards
            </div>
            <h2 className="lt-display" style={{ fontSize: 'clamp(40px, 4.8vw, 64px)', color: '#071321' }}>
              Four Pillars of Sourcing Clarity
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
            {ASSURANCE_PILLARS.map((p, idx) => {
              const active = activePillar === idx;
              return (
                <button
                  key={p.num}
                  type="button"
                  onMouseEnter={() => setActivePillar(idx)}
                  onClick={() => setActivePillar(idx)}
                  style={{
                    textAlign: 'left',
                    padding: '28px 24px',
                    background: active ? '#071321' : '#ffffff',
                    color: active ? '#ffffff' : '#071321',
                    border: '1px solid',
                    borderColor: active ? '#071321' : '#dce1e7',
                    borderTop: '3px solid',
                    borderTopColor: active ? '#ef1976' : '#dce1e7',
                    cursor: 'pointer',
                    transition: 'all 0.22s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '18px',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        letterSpacing: '0.18em',
                        color: active ? '#ef1976' : '#526071',
                        fontVariantNumeric: 'tabular-nums',
                        marginBottom: '14px',
                      }}
                    >
                      {p.num}
                    </div>
                    <h3 className="lt-display" style={{ fontSize: '30px', marginBottom: '10px', color: active ? '#ffffff' : '#071321' }}>
                      {p.title}
                    </h3>
                    <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.6, color: active ? 'rgba(235,241,249,0.8)' : '#526071' }}>
                      {p.desc}
                    </p>
                  </div>
                  <div
                    style={{
                      paddingTop: '12px',
                      borderTop: active ? '1px solid rgba(255,255,255,0.16)' : '1px solid #eef1f5',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      color: active ? '#c5ddf5' : '#d60061',
                    }}
                  >
                    {p.badge}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Heritage Timeline */}
      <section style={{ padding: '80px 0', background: '#ffffff' }}>
        <div className="lt-container">
          <div style={{ maxWidth: '640px', marginBottom: '48px' }}>
            <div className="lt-eyebrow" style={{ marginBottom: '12px' }}>
              Heritage &amp; Continuity
            </div>
            <h2 className="lt-display" style={{ fontSize: 'clamp(40px, 4.8vw, 64px)', color: '#071321' }}>
              The Journey of Lotus Tubes
            </h2>
          </div>

          <div style={{ borderTop: '2px solid #071321' }}>
            {HERITAGE_MILESTONES.map((m) => (
              <div key={m.num} className="lt-timeline-row">
                <div>
                  <div className="lt-display lt-tabular" style={{ fontSize: '52px', color: '#071321' }}>
                    {m.year}
                  </div>
                  <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#d60061', marginTop: '4px' }}>
                    {m.tag}
                  </div>
                </div>
                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: '21px', fontWeight: 700, color: '#071321' }}>
                    {m.title}
                  </h3>
                  <p style={{ margin: '0 0 14px', fontSize: '15px', lineHeight: 1.65, color: '#526071', maxWidth: '680px' }}>
                    {m.description}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {m.highlights.map((h) => (
                      <span
                        key={h}
                        style={{
                          padding: '5px 11px',
                          background: '#f5f6f8',
                          border: '1px solid #dce1e7',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#071321',
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Documentation & MTC Request Desk (Live Backend Integration) */}
      <section style={{ padding: '76px 0 92px', background: '#071321', color: '#ffffff' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 'clamp(32px, 5vw, 64px)',
              alignItems: 'start',
            }}
          >
            <div>
              <div className="lt-eyebrow lt-eyebrow--light" style={{ marginBottom: '14px' }}>
                Quality &amp; Documentation Desk
              </div>
              <h2 className="lt-display" style={{ fontSize: 'clamp(40px, 4.8vw, 64px)', color: '#ffffff', marginBottom: '18px' }}>
                Request MTC or Technical Sheets
              </h2>
              <p style={{ fontSize: '15px', lineHeight: 1.7, color: 'rgba(235,241,249,0.78)', margin: '0 0 24px' }}>
                {COMPANY_INFO.truthNote} Submit your component requirement below to check documentation availability for your order.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: '#c5ddf5', fontSize: '13.5px' }}>
                <FileCheck2 size={20} style={{ color: '#ef1976', flexShrink: 0 }} />
                <span>Requests are logged directly to our backend desk with a tracking reference.</span>
              </div>
            </div>

            <div style={{ background: '#ffffff', color: '#071321', padding: '32px' }}>
              {docResult ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <CheckCircle2 size={40} style={{ color: '#059669', margin: '0 auto 12px' }} />
                  <h3 className="lt-display" style={{ fontSize: '34px' }}>Request Logged</h3>
                  <p style={{ fontSize: '14px', color: '#526071', margin: '10px 0 20px' }}>
                    Reference: <strong style={{ color: '#071321' }}>{docResult}</strong>. Our Mumbai desk will confirm document availability for your supply batch.
                  </p>
                  <button type="button" className="lt-btn lt-btn--navy" onClick={() => setDocResult(null)}>
                    Submit Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleDocSubmit} style={{ display: 'grid', gap: '14px' }}>
                  {docError && (
                    <div style={{ display: 'flex', gap: '8px', padding: '10px 12px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', fontSize: '13px' }}>
                      <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                      <span>{docError}</span>
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                    <div>
                      <label htmlFor="doc-name" className="lt-field-label">Name *</label>
                      <input id="doc-name" className="lt-input" required value={docName} onChange={(e) => setDocName(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="doc-company" className="lt-field-label">Company</label>
                      <input id="doc-company" className="lt-input" value={docCompany} onChange={(e) => setDocCompany(e.target.value)} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                    <div>
                      <label htmlFor="doc-email" className="lt-field-label">Email *</label>
                      <input id="doc-email" type="email" className="lt-input" required value={docEmail} onChange={(e) => setDocEmail(e.target.value)} />
                    </div>
                    <div>
                      <label htmlFor="doc-phone" className="lt-field-label">Phone *</label>
                      <input id="doc-phone" type="tel" className="lt-input" required value={docPhone} onChange={(e) => setDocPhone(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="doc-type" className="lt-field-label">Document Type</label>
                    <select id="doc-type" className="lt-select" value={docType} onChange={(e) => setDocType(e.target.value)}>
                      <option value="Mill Test Certificate (MTC) Inquiry">Mill Test Certificate (MTC) Inquiry</option>
                      <option value="Technical Datasheet Request">Technical Datasheet Request</option>
                      <option value="Dimensional / Size Chart">Dimensional / Size Chart</option>
                      <option value="Custom Drawing Review">Custom Drawing Review</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="doc-ref" className="lt-field-label">Product / Grade / Size Reference</label>
                    <input id="doc-ref" className="lt-input" placeholder='e.g. SS 316L EP Tube 1.5" OD' value={docRef} onChange={(e) => setDocRef(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="doc-notes" className="lt-field-label">Additional Details</label>
                    <textarea id="doc-notes" className="lt-textarea" style={{ minHeight: '84px' }} value={docNotes} onChange={(e) => setDocNotes(e.target.value)} />
                  </div>
                  <button type="submit" disabled={submitting} className="lt-btn lt-btn--pink">
                    <span>{submitting ? 'Submitting...' : 'Request Documentation'}</span>
                    <ArrowUpRight size={14} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
