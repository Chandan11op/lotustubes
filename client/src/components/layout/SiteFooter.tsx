import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Mail, MapPin, Phone } from 'lucide-react';
import { COMPANY_INFO, LOCAL_CATEGORIES, buildWhatsAppLink } from '../../data/siteData';
import { getMasterCatalogueUrl } from '../../services/api';

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="lt-footer">
      <div className="lt-container">
        <div className="lt-footer-grid">
          <div>
            <Link to="/" style={{ display: 'inline-block', marginBottom: '18px' }}>
              <img
                src="/assets/v2/final-logo.webp"
                alt="Lotus Tubes — Stainless Steel Sanitary Tubes & Fittings"
                style={{ width: '210px', height: 'auto', display: 'block' }}
              />
            </Link>
            <p
              style={{
                fontSize: '13.5px',
                lineHeight: 1.65,
                color: 'rgba(235, 241, 249, 0.72)',
                maxWidth: '360px',
                margin: '0 0 18px',
              }}
            >
              {COMPANY_INFO.positioning} Associated with {COMPANY_INFO.legalName}, {COMPANY_INFO.city}.
            </p>
            <div style={{ fontSize: '11.5px', color: 'rgba(197, 205, 212, 0.72)', letterSpacing: '0.06em' }}>
              <div>GSTIN: {COMPANY_INFO.gstin}</div>
              <div style={{ marginTop: '4px' }}>IEC: {COMPANY_INFO.iec}</div>
            </div>
          </div>

          <div>
            <h3 className="lt-footer-heading">Navigation</h3>
            <Link to="/" className="lt-footer-link">Home</Link>
            <Link to="/about" className="lt-footer-link">About Us</Link>
            <Link to="/industries" className="lt-footer-link">Industries</Link>
            <Link to="/products" className="lt-footer-link">Products Catalogue</Link>
            <Link to="/news-social" className="lt-footer-link">News &amp; Social Activities</Link>
            <Link to="/contact" className="lt-footer-link">Contact Us</Link>
          </div>

          <div>
            <h3 className="lt-footer-heading">Core Categories</h3>
            {LOCAL_CATEGORIES.slice(0, 7).map((cat) => (
              <Link
                key={cat.slug}
                to={`/products?category=${cat.slug}`}
                className="lt-footer-link"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div>
            <h3 className="lt-footer-heading">Mumbai Desk</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13.5px', color: 'rgba(235, 241, 249, 0.8)' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <MapPin size={16} style={{ color: '#ef1976', flexShrink: 0, marginTop: '3px' }} />
                <span style={{ lineHeight: 1.5 }}>{COMPANY_INFO.address}</span>
              </div>
              <a
                href={`tel:${COMPANY_INFO.primaryPhone.replace(/\s+/g, '')}`}
                className="lt-footer-link"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', padding: 0 }}
              >
                <Phone size={15} style={{ color: '#ef1976' }} />
                <span>{COMPANY_INFO.primaryPhone}</span>
              </a>
              <a
                href={`mailto:${COMPANY_INFO.primaryEmail}`}
                className="lt-footer-link"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', padding: 0 }}
              >
                <Mail size={15} style={{ color: '#ef1976' }} />
                <span>{COMPANY_INFO.primaryEmail}</span>
              </a>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '20px' }}>
              <a
                href={buildWhatsAppLink('Hello Lotus Tubes, I would like to request a quotation for sanitary stainless steel products.')}
                target="_blank"
                rel="noopener noreferrer"
                className="lt-btn lt-btn--ghost-light"
                style={{ padding: '10px 16px', fontSize: '11px' }}
              >
                <span>WhatsApp Desk</span>
                <ArrowUpRight size={13} />
              </a>
              <a
                href={getMasterCatalogueUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="lt-btn lt-btn--pink"
                style={{ padding: '10px 16px', fontSize: '11px' }}
              >
                <Download size={13} />
                <span>Master PDF</span>
              </a>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingTop: '24px',
            fontSize: '12px',
            color: 'rgba(197, 205, 212, 0.65)',
          }}
        >
          <div>© {year} {COMPANY_INFO.brandName} ({COMPANY_INFO.legalName}). All rights reserved.</div>
          <div>{COMPANY_INFO.businessHours}</div>
        </div>
      </div>
    </footer>
  );
}
