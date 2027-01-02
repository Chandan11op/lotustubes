import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Download, FileText, Search, X } from 'lucide-react';
import {
  LOCAL_CATEGORIES,
  LOCAL_INDUSTRIES,
  LOCAL_PRODUCTS,
  type ProductCategory,
  type ProductItem,
} from '../data/siteData';
import { api, getMasterCatalogueUrl } from '../services/api';
import { RFQModal } from '../components/common/RFQModal';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialIndustry = searchParams.get('industry') || 'all';
  const initialQuery = searchParams.get('q') || '';

  const [categories, setCategories] = useState<ProductCategory[]>(LOCAL_CATEGORIES);
  const [allProducts, setAllProducts] = useState<ProductItem[]>(LOCAL_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedIndustry, setSelectedIndustry] = useState(initialIndustry);
  const [query, setQuery] = useState(initialQuery);
  const [apiMode, setApiMode] = useState<'live' | 'local'>('local');
  const [rfqTarget, setRfqTarget] = useState<ProductItem | null>(null);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedIndustry(searchParams.get('industry') || 'all');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getCategories(), api.getProducts()])
      .then(([catRes, prodRes]) => {
        if (!active) return;
        if (catRes.data?.length) setCategories(catRes.data);
        if (prodRes.data?.length) setAllProducts(prodRes.data);
        setApiMode('live');
      })
      .catch(() => {
        if (!active) return;
        setApiMode('local');
      });
    return () => {
      active = false;
    };
  }, []);

  const updateCategory = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const updateIndustry = (slug: string) => {
    setSelectedIndustry(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('industry');
    else next.set('industry', slug);
    setSearchParams(next, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (selectedCategory !== 'all' && !p.categorySlugs.includes(selectedCategory)) {
        return false;
      }
      if (selectedIndustry !== 'all' && !p.industries.includes(selectedIndustry)) {
        return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.primaryCategoryName,
          ...p.categories,
          ...p.groups,
          p.connection,
          p.finish,
          p.summary,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allProducts, selectedCategory, selectedIndustry, query]);

  const activeCatObj = categories.find((c) => c.slug === selectedCategory);
  const totalDatasheets = useMemo(() => {
    const set = new Set<string>();
    allProducts.forEach((p) => p.pdfs.forEach((pdf) => set.add(pdf.filename)));
    return set.size;
  }, [allProducts]);

  return (
    <>
      <section className="lt-hero">
        <video
          className="lt-hero-media"
          src={activeCatObj?.heroVideo || '/assets/v3/1.mp4'}
          poster={activeCatObj?.heroImage || '/assets/v3/1start.jpg'}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        />
        <div className="lt-hero-scrim" aria-hidden="true" />
        <div className="lt-container lt-hero-content">
          <div className="lt-eyebrow lt-eyebrow--light">
            Product Catalogue · {String(categories.length).padStart(2, '0')} Categories
          </div>
          <h1 className="lt-hero-title">
            {activeCatObj ? activeCatObj.name : 'Sanitary Products'}
          </h1>
          <p className="lt-hero-sub">
            {activeCatObj
              ? activeCatObj.tagline
              : 'Explore stainless steel sanitary valves, fittings, hose adapters, tank accessories, tubes, pumps, gaskets, customised spools, data centre cooling, semiconductor, and BA/EP lines.'}
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '28px',
              marginTop: '34px',
              paddingTop: '24px',
              borderTop: '1px solid rgba(197, 205, 212, 0.22)',
              alignItems: 'center',
            }}
          >
            <div>
              <div className="lt-display lt-tabular" style={{ fontSize: '42px', color: '#fff' }}>
                {allProducts.length}
              </div>
              <div style={{ fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c5cdd4' }}>
                Unique Product Lines
              </div>
            </div>
            <div>
              <div className="lt-display lt-tabular" style={{ fontSize: '42px', color: '#fff' }}>
                {categories.length}
              </div>
              <div style={{ fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c5cdd4' }}>
                Core Categories
              </div>
            </div>
            <div>
              <div className="lt-display lt-tabular" style={{ fontSize: '42px', color: '#fff' }}>
                {totalDatasheets}
              </div>
              <div style={{ fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase', color: '#c5cdd4' }}>
                PDF Datasheets
              </div>
            </div>

            <div style={{ marginLeft: 'auto', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <a
                href={getMasterCatalogueUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="lt-btn lt-btn--pink"
              >
                <Download size={14} />
                <span>Master Catalogue PDF</span>
              </a>
              <button
                type="button"
                className="lt-btn lt-btn--ghost-light"
                onClick={() => setRfqTarget({
                  id: 'general-boq',
                  slug: '',
                  name: activeCatObj ? `${activeCatObj.name} BOQ` : 'Multi-Product BOQ',
                  primaryCategorySlug: activeCatObj?.slug || '',
                  primaryCategoryName: activeCatObj?.name || 'General',
                  categorySlugs: [],
                  categories: [],
                  groups: [],
                  industries: [],
                  image: '',
                  images: [],
                  sizeChart: '',
                  pdfs: [],
                  material: '',
                  finish: '',
                  connection: '',
                  sizes: '',
                  availability: '',
                  documentation: '',
                  summary: '',
                  featured: false,
                })}
              >
                Submit BOQ / RFQ
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 11-Category Horizontal Visual Selector */}
      <section style={{ background: '#f5f6f8', borderBottom: '1px solid #dce1e7', padding: '24px 0' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'flex',
              gap: '10px',
              overflowX: 'auto',
              paddingBottom: '6px',
            }}
            role="tablist"
            aria-label="Product categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => updateCategory('all')}
              style={{
                padding: '10px 18px',
                fontSize: '11.5px',
                fontWeight: 700,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                border: '1px solid',
                borderColor: selectedCategory === 'all' ? '#071321' : '#dce1e7',
                background: selectedCategory === 'all' ? '#071321' : '#ffffff',
                color: selectedCategory === 'all' ? '#ffffff' : '#071321',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              All ({allProducts.length})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateCategory(cat.slug)}
                  style={{
                    padding: '10px 16px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    letterSpacing: '0.09em',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                    border: '1px solid',
                    borderColor: active ? '#d60061' : '#dce1e7',
                    background: active ? '#d60061' : '#ffffff',
                    color: active ? '#ffffff' : '#071321',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'border-color 0.18s ease, background-color 0.18s ease',
                  }}
                >
                  <span style={{ opacity: 0.72, marginRight: '6px' }}>{cat.number}</span>
                  {cat.shortName} ({cat.productCount})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar + Product Grid */}
      <section style={{ padding: '44px 0 88px', background: '#ffffff' }}>
        <div className="lt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '14px',
              alignItems: 'end',
              paddingBottom: '28px',
              marginBottom: '32px',
              borderBottom: '1px solid #dce1e7',
            }}
          >
            <div>
              <label htmlFor="prod-search" className="lt-field-label">
                Search Catalogue
              </label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#526071',
                  }}
                />
                <input
                  id="prod-search"
                  className="lt-input"
                  style={{ paddingLeft: '36px', paddingRight: query ? '36px' : '14px' }}
                  placeholder="Valve, elbow, TC clamp, EP pipe..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery('')}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 0,
                      color: '#526071',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="prod-industry" className="lt-field-label">
                Filter by Industry
              </label>
              <select
                id="prod-industry"
                className="lt-select"
                value={selectedIndustry}
                onChange={(e) => updateIndustry(e.target.value)}
              >
                <option value="all">All Industries</option>
                {LOCAL_INDUSTRIES.map((ind) => (
                  <option key={ind.slug} value={ind.slug}>
                    {ind.number} · {ind.name}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingBottom: '8px' }}>
              <div style={{ fontSize: '12px', color: '#526071', fontVariantNumeric: 'tabular-nums' }}>
                Showing <strong style={{ color: '#071321' }}>{filteredProducts.length}</strong> of {allProducts.length} items
                {apiMode === 'live' ? ' · API synced' : ''}
              </div>
              {(selectedCategory !== 'all' || selectedIndustry !== 'all' || query) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    updateCategory('all');
                    updateIndustry('all');
                  }}
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: '#d60061',
                    background: 'none',
                    border: 0,
                    cursor: 'pointer',
                  }}
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div
              style={{
                border: '1px dashed #c5cdd4',
                background: '#f5f6f8',
                padding: '64px 24px',
                textAlign: 'center',
              }}
            >
              <h2 className="lt-display" style={{ fontSize: '40px', color: '#071321' }}>
                No Matching Components
              </h2>
              <p style={{ color: '#526071', fontSize: '14px', maxWidth: '420px', margin: '10px auto 24px' }}>
                Clear your search or category filters to browse the full sanitary stainless steel portfolio.
              </p>
              <button
                type="button"
                className="lt-btn lt-btn--navy"
                onClick={() => {
                  setQuery('');
                  updateCategory('all');
                  updateIndustry('all');
                }}
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '22px',
              }}
            >
              {filteredProducts.map((product) => (
                <article
                  key={product.slug}
                  className="lt-card-lift"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #dce1e7',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  <Link
                    to={`/products/${product.slug}`}
                    style={{
                      display: 'block',
                      position: 'relative',
                      aspectRatio: '4 / 3',
                      background: '#f5f6f8',
                      borderBottom: '1px solid #dce1e7',
                      overflow: 'hidden',
                    }}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/assets/v3/1end.jpg';
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        padding: '18px',
                        background: '#ffffff',
                      }}
                    />
                    {product.pdfs.length > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 8px',
                          background: '#071321',
                          color: '#ffffff',
                          fontSize: '10px',
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                        }}
                      >
                        <FileText size={11} />
                        {product.pdfs.length} PDF
                      </span>
                    )}
                  </Link>

                  <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: '16px' }}>
                    <div>
                      <div
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          letterSpacing: '0.15em',
                          textTransform: 'uppercase',
                          color: '#d60061',
                          marginBottom: '6px',
                        }}
                      >
                        {product.primaryCategoryName}
                      </div>
                      <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700, lineHeight: 1.28, color: '#071321' }}>
                        <Link
                          to={`/products/${product.slug}`}
                          style={{ color: 'inherit', textDecoration: 'none' }}
                        >
                          {product.name}
                        </Link>
                      </h2>
                      <p style={{ margin: 0, fontSize: '13px', color: '#526071', lineHeight: 1.55 }}>
                        {product.connection}
                      </p>
                    </div>

                    <div
                      style={{
                        paddingTop: '14px',
                        borderTop: '1px solid #eef1f5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                      }}
                    >
                      <Link
                        to={`/products/${product.slug}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          color: '#071321',
                          textDecoration: 'none',
                        }}
                      >
                        <span>Specs</span>
                        <ArrowRight size={13} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setRfqTarget(product)}
                        style={{
                          padding: '7px 12px',
                          background: '#f5f6f8',
                          border: '1px solid #dce1e7',
                          color: '#071321',
                          fontSize: '11px',
                          fontWeight: 700,
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          cursor: 'pointer',
                        }}
                      >
                        RFQ
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Truthful Catalogue Note */}
          <div
            style={{
              marginTop: '56px',
              padding: '22px 26px',
              background: '#f5f6f8',
              borderLeft: '3px solid #d60061',
              fontSize: '13px',
              color: '#526071',
              lineHeight: 1.6,
            }}
          >
            <strong style={{ color: '#071321' }}>Specification &amp; Supply Note:</strong> Exact material grade (SS 304 / SS 316L), surface roughness (Ra), dimensional tolerances, Mill Test Certificate (MTC) availability, stock status, pricing, and dispatch timelines are confirmed per enquiry.
          </div>
        </div>
      </section>

      <RFQModal
        open={Boolean(rfqTarget)}
        onClose={() => setRfqTarget(null)}
        productSlug={rfqTarget?.slug || ''}
        productName={rfqTarget?.name || 'General Sanitary Piping'}
        defaultConnection={rfqTarget?.connection || ''}
      />
    </>
  );
}
