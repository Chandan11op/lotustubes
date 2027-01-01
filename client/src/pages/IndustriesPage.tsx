import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import {
  LOCAL_INDUSTRIES,
  LOCAL_PRODUCTS,
  buildWhatsAppLink,
  type IndustryProfile,
  type ProductItem,
} from '../data/siteData';
import { api } from '../services/api';
import { RFQModal } from '../components/common/RFQModal';

export function IndustriesPage() {
  const { slug } = useParams<{ slug?: string }>();
  const [industries, setIndustries] = useState<IndustryProfile[]>(LOCAL_INDUSTRIES);
  const [products, setProducts] = useState<ProductItem[]>(LOCAL_PRODUCTS);
  const [activeSlug, setActiveSlug] = useState<string>(slug || LOCAL_INDUSTRIES[0].slug);
  const [rfqIndustry, setRfqIndustry] = useState<IndustryProfile | null>(null);

  useEffect(() => {
    if (slug && industries.some((i) => i.slug === slug)) {
      setActiveSlug(slug);
    }
  }, [slug, industries]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getIndustries(), api.getProducts()])
      .then(([indRes, prodRes]) => {
        if (!active) return;
        if (indRes.data?.length) setIndustries(indRes.data);
        if (prodRes.data?.length) setProducts(prodRes.data);
      })
      .catch(() => {
        // Fallback already seeded from verified local assets
      });
    return () => {
      active = false;
    };
  }, []);

  const current = industries.find((i) => i.slug === activeSlug) || industries[0];

  const matchingProducts = useMemo(() => {
    return products.filter((p) => p.industries.includes(current.slug)).slice(0, 8);
  }, [products, current.slug]);

  return (
    <>
      <section className="lt-hero">
        <video
          key={current.heroVideo}
          className="lt-hero-media"
          src={current.heroVideo}
          poster={current.heroImage}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
        <div className="lt-hero-scrim" aria-hidden="true" />
        <div className="lt-container lt-hero-content">
          <div className="lt-eyebrow lt-eyebrow--light">
            Industries We Serve · {current.number} / {String(industries.length).padStart(2, '0')}
          </div>
          <h1 className="lt-hero-title">{current.name}</h1>
          <p className="lt-hero-sub">{current.summary}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '30px' }}>
            <button
              type="button"
              className="lt-btn lt-btn--pink"
              onClick={() => setRfqIndustry(current)}
            >
              <span>Request Sector RFQ</span>
              <ArrowUpRight size={14} />
            </button>
            <a
              href={buildWhatsAppLink(
                `Hello Lotus Tubes, I have a hygienic piping enquiry for ${current.name}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="lt-btn lt-btn--ghost-light"
            >
              WhatsApp Desk
            </a>
          </div>
        </div>
      </section>

      {/* Sector Selector Strip */}
      <section style={{ background: '#071321', borderBottom: '1px solid rgba(197,205,212,0.18)' }}>
        <div className="lt-container">
          <div
            style={{ display: 'flex', overflowX: 'auto', gap: '0' }}
            role="tablist"
            aria-label="Industries"
          >
            {industries.map((ind) => {
              const active = ind.slug === current.slug;
              return (
                <button
                  key={ind.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSlug(ind.slug)}
                  style={{
                    flex: '1 0 auto',
                    padding: '18px 20px',
                    background: active ? 'rgba(255,255,255,0.06)' : 'transparent',
                    color: active ? '#ffffff' : 'rgba(197,205,212,0.72)',
                    border: 0,
                    borderBottom: '3px solid',
                    borderBottomColor: active ? ind.accentColor : 'transparent',
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'color 0.2s ease, background-color 0.2s ease',
                  }}
                >
                  <span style={{ color: ind.accentColor, marginRight: '8px', fontVariantNumeric: 'tabular-nums' }}>
                    {ind.number}
                  </span>
                  {ind.shortName}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Sector Deep Dive */}
      <section style={{ padding: '72px 0', background: '#ffffff' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
              gap: 'clamp(32px, 5vw, 64px)',
              alignItems: 'center',
            }}
          >
            <div>
              <div className="lt-eyebrow" style={{ marginBottom: '14px' }}>
                {current.headline} · Sector {current.number}
              </div>
              <h2 className="lt-display" style={{ fontSize: 'clamp(42px, 5vw, 68px)', color: '#071321', marginBottom: '18px' }}>
                {current.name}
              </h2>
              <p style={{ fontSize: '15.5px', lineHeight: 1.68, color: '#526071', margin: '0 0 24px' }}>
                {current.overview}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '26px' }}>
                {current.focusPoints.map((pt) => (
                  <div key={pt} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '14px', color: '#071321' }}>
                    <span
                      style={{
                        width: 20,
                        height: 20,
                        background: '#071321',
                        color: current.accentColor,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px',
                      }}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span style={{ lineHeight: 1.5 }}>{pt}</span>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {current.considerations.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      padding: '6px 12px',
                      background: '#f5f6f8',
                      border: '1px solid #dce1e7',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: '#071321',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '14px' }}>
              <div style={{ aspectRatio: '16 / 9', overflow: 'hidden', border: '1px solid #dce1e7', background: '#071321' }}>
                <img
                  src={current.heroImage}
                  alt={current.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div style={{ aspectRatio: '16 / 10', overflow: 'hidden', border: '1px solid #dce1e7', background: '#071321' }}>
                  <img
                    src={current.detailImage}
                    alt={`${current.shortName} process line`}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div
                  style={{
                    background: '#071321',
                    color: '#ffffff',
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ fontSize: '10.5px', letterSpacing: '0.18em', textTransform: 'uppercase', color: current.accentColor }}>
                    Catalogue Link
                  </div>
                  <div>
                    <div className="lt-display lt-tabular" style={{ fontSize: '44px', color: '#ffffff' }}>
                      {matchingProducts.length}+
                    </div>
                    <Link
                      to={`/products?industry=${current.slug}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#ffffff',
                        textDecoration: 'none',
                        fontSize: '12px',
                        fontWeight: 600,
                        marginTop: '6px',
                      }}
                    >
                      <span>View Compatible Items</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Compatible Product Cards */}
          <div style={{ marginTop: '68px', paddingTop: '48px', borderTop: '1px solid #dce1e7' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginBottom: '28px' }}>
              <div>
                <div className="lt-eyebrow" style={{ marginBottom: '10px' }}>
                  Recommended Components
                </div>
                <h3 className="lt-display" style={{ fontSize: '42px', color: '#071321' }}>
                  For {current.shortName} Lines
                </h3>
              </div>
              <Link to={`/products?industry=${current.slug}`} className="lt-link-underline">
                Explore All Matching
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '18px' }}>
              {matchingProducts.map((p) => (
                <Link
                  key={p.slug}
                  to={`/products/${p.slug}`}
                  className="lt-card-lift"
                  style={{
                    background: '#f5f6f8',
                    border: '1px solid #dce1e7',
                    textDecoration: 'none',
                    color: '#071321',
                    display: 'block',
                  }}
                >
                  <div style={{ aspectRatio: '4 / 3', background: '#ffffff', padding: '16px', borderBottom: '1px solid #dce1e7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={p.image} alt={p.name} loading="lazy" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                  </div>
                  <div style={{ padding: '16px' }}>
                    <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#d60061', marginBottom: '4px' }}>
                      {p.primaryCategoryName}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 700, lineHeight: 1.3 }}>{p.name}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Complete 6-Industry Matrix */}
      <section style={{ padding: '72px 0 88px', background: '#f5f6f8', borderTop: '1px solid #dce1e7' }}>
        <div className="lt-container">
          <div style={{ marginBottom: '36px' }}>
            <div className="lt-eyebrow" style={{ marginBottom: '10px' }}>Complete Sector Index</div>
            <h2 className="lt-display" style={{ fontSize: 'clamp(42px, 5vw, 64px)', color: '#071321' }}>
              Six Core Process Industries
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {industries.map((ind) => (
              <article
                key={ind.slug}
                className="lt-card-lift"
                style={{
                  background: '#ffffff',
                  border: '1px solid',
                  borderColor: ind.slug === current.slug ? '#071321' : '#dce1e7',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ aspectRatio: '16 / 9', overflow: 'hidden', background: '#071321' }}>
                  <img
                    src={ind.heroImage}
                    alt={ind.name}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ padding: '22px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: '16px' }}>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.16em', color: '#d60061', fontVariantNumeric: 'tabular-nums', marginBottom: '6px' }}>
                      SECTOR {ind.number}
                    </div>
                    <h3 className="lt-display" style={{ fontSize: '30px', color: '#071321', marginBottom: '8px' }}>
                      {ind.name}
                    </h3>
                    <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.55, color: '#526071' }}>
                      {ind.summary}
                    </p>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px', borderTop: '1px solid #eef1f5' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSlug(ind.slug);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: 0,
                        fontSize: '11.5px',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        color: '#071321',
                        cursor: 'pointer',
                      }}
                    >
                      Inspect Sector →
                    </button>
                    <button
                      type="button"
                      onClick={() => setRfqIndustry(ind)}
                      style={{
                        background: 'none',
                        border: 0,
                        padding: 0,
                        fontSize: '11.5px',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        textTransform: 'uppercase',
                        color: '#d60061',
                        cursor: 'pointer',
                      }}
                    >
                      Request RFQ
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <RFQModal
        open={Boolean(rfqIndustry)}
        onClose={() => setRfqIndustry(null)}
        productName={rfqIndustry ? `${rfqIndustry.name} Piping Enquiry` : 'Industry Piping Enquiry'}
      />
    </>
  );
}
