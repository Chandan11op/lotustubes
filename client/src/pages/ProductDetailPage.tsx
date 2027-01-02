import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Download, FileText, Ruler } from 'lucide-react';
import {
  LOCAL_PRODUCTS,
  buildWhatsAppLink,
  type ProductItem,
} from '../data/siteData';
import { api, getDatasheetDownloadUrl } from '../services/api';
import { RFQModal } from '../components/common/RFQModal';

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const localMatch = LOCAL_PRODUCTS.find((p) => p.slug === slug) || null;
  const localRelated = localMatch
    ? LOCAL_PRODUCTS.filter(
        (p) => p.primaryCategorySlug === localMatch.primaryCategorySlug && p.slug !== localMatch.slug
      ).slice(0, 4)
    : [];

  const [product, setProduct] = useState<ProductItem | null>(localMatch);
  const [related, setRelated] = useState<ProductItem[]>(localRelated);
  const [activeImage, setActiveImage] = useState<string>(localMatch?.image || '');
  const [showChart, setShowChart] = useState(false);
  const [rfqOpen, setRfqOpen] = useState(false);

  useEffect(() => {
    setProduct(localMatch);
    setRelated(localRelated);
    setActiveImage(localMatch?.image || '');
    setShowChart(false);

    let active = true;
    api
      .getProductBySlug(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.data);
        setRelated(res.related || []);
        setActiveImage(res.data.image || res.data.images[0] || '');
      })
      .catch(() => {
        // Keep verified local catalog match
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (!product) {
    return (
      <section style={{ padding: '100px 0', textAlign: 'center' }}>
        <div className="lt-container">
          <div className="lt-eyebrow" style={{ marginBottom: '16px' }}>404 · Product</div>
          <h1 className="lt-display" style={{ fontSize: '64px', color: '#071321' }}>
            Product Not Found
          </h1>
          <p style={{ color: '#526071', margin: '14px auto 28px', maxWidth: '420px' }}>
            The component you requested could not be found in the current catalogue.
          </p>
          <Link to="/products" className="lt-btn lt-btn--navy">
            Browse All Products
          </Link>
        </div>
      </section>
    );
  }

  const specRows: Array<[string, string]> = [
    ['Category', product.categories.join(' · ')],
    ['Sub-Groups', product.groups.join(' · ')],
    ['Material Options', product.material],
    ['Surface Finish', product.finish],
    ['End Connection', product.connection],
    ['Dimensions / OD', product.sizes],
    ['Availability', product.availability],
    ['Documentation', product.documentation],
  ];

  return (
    <>
      <section style={{ background: '#f5f6f8', borderBottom: '1px solid #dce1e7', padding: '18px 0' }}>
        <div className="lt-container" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', fontSize: '12px', color: '#526071' }}>
          <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#071321', textDecoration: 'none', fontWeight: 600 }}>
            <ArrowLeft size={14} />
            <span>Products</span>
          </Link>
          <span>/</span>
          <Link
            to={`/products?category=${product.primaryCategorySlug}`}
            style={{ color: '#526071', textDecoration: 'none' }}
          >
            {product.primaryCategoryName}
          </Link>
          <span>/</span>
          <span style={{ color: '#071321', fontWeight: 600 }}>{product.name}</span>
        </div>
      </section>

      <section style={{ padding: '48px 0 72px', background: '#ffffff' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
              gap: 'clamp(32px, 5vw, 64px)',
              alignItems: 'start',
            }}
          >
            {/* Gallery Column */}
            <div>
              <div
                style={{
                  aspectRatio: '4 / 3',
                  background: '#ffffff',
                  border: '1px solid #dce1e7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '24px',
                  position: 'relative',
                }}
              >
                <img
                  src={showChart && product.sizeChart ? product.sizeChart : activeImage || product.image}
                  alt={showChart ? `${product.name} size chart` : product.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/assets/v3/1end.jpg';
                  }}
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
                {showChart && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '14px',
                      left: '14px',
                      padding: '5px 10px',
                      background: '#071321',
                      color: '#fff',
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Reference Size Chart
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
                {product.images.map((imgUrl, idx) => {
                  const isActive = !showChart && (activeImage || product.image) === imgUrl;
                  return (
                    <button
                      key={imgUrl}
                      type="button"
                      onClick={() => {
                        setShowChart(false);
                        setActiveImage(imgUrl);
                      }}
                      aria-label={`View image ${idx + 1}`}
                      style={{
                        width: '76px',
                        height: '76px',
                        padding: '6px',
                        background: '#ffffff',
                        border: '2px solid',
                        borderColor: isActive ? '#d60061' : '#dce1e7',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={imgUrl}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </button>
                  );
                })}

                {product.sizeChart && (
                  <button
                    type="button"
                    onClick={() => setShowChart((v) => !v)}
                    style={{
                      height: '76px',
                      padding: '0 14px',
                      background: showChart ? '#071321' : '#f5f6f8',
                      color: showChart ? '#ffffff' : '#071321',
                      border: '2px solid',
                      borderColor: showChart ? '#071321' : '#dce1e7',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    <Ruler size={15} />
                    <span>Size Chart</span>
                  </button>
                )}
              </div>
            </div>

            {/* Specification & Actions Column */}
            <div>
              <div className="lt-eyebrow" style={{ color: '#071321', marginBottom: '12px' }}>
                {product.primaryCategoryName}
              </div>
              <h1 className="lt-display" style={{ fontSize: 'clamp(44px, 5vw, 72px)', color: '#071321', marginBottom: '16px' }}>
                {product.name}
              </h1>
              <p style={{ fontSize: '15.5px', lineHeight: 1.65, color: '#526071', margin: '0 0 28px' }}>
                {product.summary}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '32px' }}>
                <button
                  type="button"
                  onClick={() => setRfqOpen(true)}
                  className="lt-btn lt-btn--pink"
                >
                  <span>Request Official RFQ</span>
                  <ArrowUpRight size={14} />
                </button>
                <a
                  href={buildWhatsAppLink(
                    `Hello Lotus Tubes, I would like a quotation for ${product.name} (${product.primaryCategoryName}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lt-btn lt-btn--ghost-dark"
                >
                  WhatsApp Enquiry
                </a>
              </div>

              {/* Specification Table */}
              <div style={{ borderTop: '2px solid #071321', marginBottom: '28px' }}>
                {specRows.map(([label, val]) => (
                  <div
                    key={label}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '160px 1fr',
                      gap: '16px',
                      padding: '12px 0',
                      borderBottom: '1px solid #dce1e7',
                      fontSize: '13.5px',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#071321', textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.1em' }}>
                      {label}
                    </div>
                    <div style={{ color: '#526071' }}>{val}</div>
                  </div>
                ))}
              </div>

              {/* Individual Datasheets */}
              {product.pdfs.length > 0 && (
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#071321', marginBottom: '10px' }}>
                    Reference Technical Datasheets
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {product.pdfs.map((pdf) => (
                      <a
                        key={pdf.filename}
                        href={getDatasheetDownloadUrl(pdf.relativePath)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '12px 16px',
                          background: '#f5f6f8',
                          border: '1px solid #dce1e7',
                          color: '#071321',
                          textDecoration: 'none',
                          fontSize: '13px',
                          fontWeight: 600,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                          <FileText size={16} style={{ color: '#d60061' }} />
                          <span>{pdf.title}</span>
                        </span>
                        <Download size={15} style={{ color: '#526071', flexShrink: 0 }} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Related Components */}
      {related.length > 0 && (
        <section style={{ padding: '64px 0 88px', background: '#f5f6f8', borderTop: '1px solid #dce1e7' }}>
          <div className="lt-container">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginBottom: '32px' }}>
              <div>
                <div className="lt-eyebrow" style={{ marginBottom: '10px' }}>
                  Related Components
                </div>
                <h2 className="lt-display" style={{ fontSize: '46px', color: '#071321' }}>
                  More in {product.primaryCategoryName}
                </h2>
              </div>
              <Link to={`/products?category=${product.primaryCategorySlug}`} className="lt-link-underline">
                View Category
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
              {related.map((item) => (
                <Link
                  key={item.slug}
                  to={`/products/${item.slug}`}
                  className="lt-card-lift"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #dce1e7',
                    textDecoration: 'none',
                    color: '#071321',
                    display: 'block',
                  }}
                >
                  <div style={{ aspectRatio: '4 / 3', padding: '16px', borderBottom: '1px solid #dce1e7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={item.image} alt={item.name} loading="lazy" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                  </div>
                  <div style={{ padding: '16px' }}>
                    <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#d60061', marginBottom: '4px' }}>
                      {item.primaryCategoryName}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 700, lineHeight: 1.3 }}>{item.name}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <RFQModal
        open={rfqOpen}
        onClose={() => setRfqOpen(false)}
        productSlug={product.slug}
        productName={product.name}
        defaultConnection={product.connection}
      />
    </>
  );
}
