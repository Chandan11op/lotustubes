import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section
      style={{
        minHeight: '70dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '80px 20px',
        textAlign: 'center',
        background: '#ffffff',
      }}
    >
      <div>
        <div className="lt-eyebrow" style={{ marginBottom: '16px' }}>
          Error 404
        </div>
        <h1 className="lt-display" style={{ fontSize: 'clamp(72px, 14vw, 152px)', color: '#071321' }}>
          Page Not Found
        </h1>
        <p style={{ color: '#526071', fontSize: '15px', maxWidth: '420px', margin: '14px auto 28px', lineHeight: 1.6 }}>
          The page you are looking for has moved or does not exist.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center' }}>
          <Link to="/" className="lt-btn lt-btn--navy">
            Return Home
          </Link>
          <Link to="/products" className="lt-btn lt-btn--pink">
            Explore Products
          </Link>
        </div>
      </div>
    </section>
  );
}
