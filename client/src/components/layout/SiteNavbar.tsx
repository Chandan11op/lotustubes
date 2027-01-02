import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { COMPANY_INFO } from '../../data/siteData';

const NAV_ITEMS = [
  { to: '/about', label: 'About Us', code: '01' },
  { to: '/industries', label: 'Industries', code: '02' },
  { to: '/products', label: 'Products', code: '03' },
  { to: '/news-social', label: 'News & Social', code: '04' },
  { to: '/contact', label: 'Contact Us', code: '05' },
] as const;

export function SiteNavbar() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [homeLightPill, setHomeLightPill] = useState(true);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isHome) return;
    const syncTone = () => {
      const y = window.scrollY;
      // Opening Lotus flower sits on bright white before dark hero footage sweeps in (~7% of 960vh).
      const vh = window.innerHeight || 900;
      const inEarlyWhite = y < vh * 0.55;
      const inBrandLockupWhite = y > vh * 6.8 && y < vh * 9.8;
      setHomeLightPill(inEarlyWhite || inBrandLockupWhite);
    };
    syncTone();
    window.addEventListener('scroll', syncTone, { passive: true });
    return () => window.removeEventListener('scroll', syncTone);
  }, [isHome]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <>
      {isHome ? (
        <>
          <nav
            className={`lt-nav-home-pill ${homeLightPill ? 'lt-nav-home-pill--light' : ''}`}
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} className="lt-nav-home-link">
                {item.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            className="lt-nav-home-mobile-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
          >
            <Menu size={15} />
            <span>Menu</span>
          </button>
        </>
      ) : (
        <header className="lt-nav-bar">
          <div className="lt-container lt-nav-inner">
            <Link to="/" className="lt-nav-brand" aria-label="Lotus Tubes — Home">
              <img src="/assets/v3/flower.webp" alt="" />
              <span>LOTUS TUBES</span>
            </Link>

            <nav className="lt-nav-links" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => (
                <NavLink key={item.to} to={item.to} className="lt-nav-link">
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="lt-nav-actions">
              <Link to="/contact#enquiry" className="lt-btn lt-btn--pink">
                <span>Request RFQ</span>
                <ArrowUpRight size={14} />
              </Link>
              <button
                type="button"
                className="lt-nav-burger"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
              >
                <Menu size={18} />
              </button>
            </div>
          </div>
        </header>
      )}

      {drawerOpen && (
        <div
          className="lt-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div className="lt-drawer">
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '20px',
                  borderBottom: '1px solid rgba(197, 205, 212, 0.2)',
                }}
              >
                <Link to="/" className="lt-nav-brand" onClick={() => setDrawerOpen(false)}>
                  <img src="/assets/v3/flower.webp" alt="" />
                  <span>LOTUS TUBES</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.22)',
                    color: '#fff',
                    width: 36,
                    height: 36,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Mobile navigation" style={{ marginTop: '12px' }}>
                <Link
                  to="/"
                  className="lt-drawer-link"
                  aria-current={isHome ? 'page' : undefined}
                  onClick={() => setDrawerOpen(false)}
                >
                  Home <span>00</span>
                </Link>
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className="lt-drawer-link"
                    onClick={() => setDrawerOpen(false)}
                  >
                    {item.label} <span>{item.code}</span>
                  </NavLink>
                ))}
              </nav>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link
                to="/contact#enquiry"
                className="lt-btn lt-btn--pink"
                style={{ width: '100%' }}
                onClick={() => setDrawerOpen(false)}
              >
                Request a Quotation
              </Link>
              <div style={{ fontSize: '12px', color: 'rgba(235,241,249,0.7)', lineHeight: 1.5 }}>
                <div>{COMPANY_INFO.primaryPhone}</div>
                <div>{COMPANY_INFO.primaryEmail}</div>
                <div>{COMPANY_INFO.city}, India</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
