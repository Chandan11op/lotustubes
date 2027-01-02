import { useEffect, useState, type FormEvent } from 'react';
import { X, CheckCircle2, AlertCircle, ArrowUpRight } from 'lucide-react';
import { api } from '../../services/api';
import { buildWhatsAppLink } from '../../data/siteData';

interface RFQModalProps {
  open: boolean;
  onClose: () => void;
  productSlug?: string;
  productName?: string;
  defaultConnection?: string;
}

export function RFQModal({
  open,
  onClose,
  productSlug = '',
  productName = 'General Sanitary Piping',
  defaultConnection = '',
}: RFQModalProps) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [materialGrade, setMaterialGrade] = useState('SS 316L');
  const [finish, setFinish] = useState('Electropolished (EP)');
  const [connection, setConnection] = useState(defaultConnection);
  const [sizes, setSizes] = useState('');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ reference: string; whatsappDirectLink?: string } | null>(null);

  useEffect(() => {
    setConnection(defaultConnection);
  }, [defaultConnection, productName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitEnquiry({
        productSlug,
        productName,
        name,
        company,
        email,
        phone,
        location,
        materialGrade,
        finish,
        connection,
        sizes,
        quantity,
        notes,
      });
      setResult({
        reference: res.data.reference,
        whatsappDirectLink: res.data.whatsappDirectLink,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the quotation server right now. Please connect via WhatsApp or email sales@lotustubes.com.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setResult(null);
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Request quotation for ${productName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(4, 11, 20, 0.76)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <div
        style={{
          width: 'min(680px, 100%)',
          maxHeight: '92dvh',
          overflowY: 'auto',
          background: '#ffffff',
          color: '#071321',
          border: '1px solid #dce1e7',
        }}
      >
        <div
          style={{
            background: '#071321',
            color: '#ffffff',
            padding: '22px 28px',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <div className="lt-eyebrow lt-eyebrow--light" style={{ marginBottom: '8px' }}>
              Request Quotation (RFQ)
            </div>
            <h2 className="lt-display" style={{ fontSize: '34px', color: '#ffffff' }}>
              {productName}
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#ffffff',
              width: 36,
              height: 36,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '28px' }}>
          {result ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <CheckCircle2 size={44} style={{ color: '#059669', margin: '0 auto 14px' }} />
              <h3 className="lt-display" style={{ fontSize: '38px', color: '#071321' }}>
                RFQ Logged
              </h3>
              <p style={{ fontSize: '14px', color: '#526071', margin: '8px 0 18px' }}>
                Reference: <strong style={{ color: '#071321' }}>{result.reference}</strong>. Our Mumbai desk will confirm pricing, grade, finish, MTC availability, and lead time.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
                <a
                  href={
                    result.whatsappDirectLink ||
                    buildWhatsAppLink(`Hello Lotus Tubes, my RFQ reference is ${result.reference} for ${productName}.`)
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lt-btn lt-btn--pink"
                >
                  <span>Follow Up on WhatsApp</span>
                  <ArrowUpRight size={14} />
                </a>
                <button type="button" onClick={resetAndClose} className="lt-btn lt-btn--ghost-dark">
                  Close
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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-name">Full Name *</label>
                  <input id="rfq-name" className="lt-input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
                </div>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-company">Company *</label>
                  <input id="rfq-company" className="lt-input" required value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Organisation" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-email">Work Email *</label>
                  <input id="rfq-email" type="email" className="lt-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" />
                </div>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-phone">Phone / WhatsApp *</label>
                  <input id="rfq-phone" type="tel" className="lt-input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98XXXXXXXX" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-grade">Material Grade</label>
                  <select id="rfq-grade" className="lt-select" value={materialGrade} onChange={(e) => setMaterialGrade(e.target.value)}>
                    <option value="SS 316L">SS 316L</option>
                    <option value="SS 304">SS 304</option>
                    <option value="Confirm Grade">Confirm / Advise</option>
                  </select>
                </div>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-finish">Surface Finish</label>
                  <select id="rfq-finish" className="lt-select" value={finish} onChange={(e) => setFinish(e.target.value)}>
                    <option value="Electropolished (EP)">Electropolished (EP)</option>
                    <option value="Mechanically Polished (MP)">Mechanically Polished (MP)</option>
                    <option value="Bright Annealed (BA)">Bright Annealed (BA)</option>
                    <option value="Confirm per Enquiry">Confirm per Enquiry</option>
                  </select>
                </div>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-qty">Quantity *</label>
                  <input id="rfq-qty" className="lt-input" required value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 50 pcs / 120 m" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-size">Sizes / OD / DN</label>
                  <input id="rfq-size" className="lt-input" value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder='e.g. 1.5" OD, 2" TC' />
                </div>
                <div>
                  <label className="lt-field-label" htmlFor="rfq-location">Delivery Location *</label>
                  <input id="rfq-location" className="lt-input" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country" />
                </div>
              </div>

              <div>
                <label className="lt-field-label" htmlFor="rfq-conn">Connection Type</label>
                <input id="rfq-conn" className="lt-input" value={connection} onChange={(e) => setConnection(e.target.value)} placeholder="Tri-Clamp / Butt-Weld / SMS Union" />
              </div>

              <div>
                <label className="lt-field-label" htmlFor="rfq-notes">Technical Notes / BOQ Details</label>
                <textarea id="rfq-notes" className="lt-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Include MTC requirements, drawing numbers, or delivery schedule..." />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingTop: '6px' }}>
                <span style={{ fontSize: '11.5px', color: '#526071' }}>
                  Pricing, stock &amp; MTC confirmed per enquiry.
                </span>
                <button type="submit" disabled={submitting} className="lt-btn lt-btn--pink">
                  {submitting ? 'Submitting...' : 'Submit RFQ'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
