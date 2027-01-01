import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, Search, X } from 'lucide-react';
import {
  LOCAL_NEWS_FALLBACK,
  buildWhatsAppLink,
  type NewsPost,
} from '../data/siteData';
import { api } from '../services/api';

export function NewsSocialPage() {
  const [posts, setPosts] = useState<NewsPost[]>(LOCAL_NEWS_FALLBACK);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [query, setQuery] = useState('');
  const [activePost, setActivePost] = useState<NewsPost | null>(null);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .getNews({ sort: sortOrder })
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res.data)) {
          setPosts(res.data);
          setIsLive(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setIsLive(false);
      });
    return () => {
      active = false;
    };
  }, [sortOrder]);

  useEffect(() => {
    if (!activePost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePost(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePost]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    posts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...posts]
      .sort((a, b) => {
        const ta = new Date(a.date || a.createdAt || 0).getTime();
        const tb = new Date(b.date || b.createdAt || 0).getTime();
        return sortOrder === 'newest' ? tb - ta : ta - tb;
      })
      .filter((p) => {
        if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
        if (q) {
          const hay = `${p.title} ${p.summary} ${p.content} ${p.category} ${p.author}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [posts, selectedCategory, sortOrder, query]);

  const leadPost = selectedCategory === 'All' && !query.trim() && sortOrder === 'newest'
    ? filtered[0] || null
    : null;
  const gridPosts = leadPost ? filtered.slice(1) : filtered;

  return (
    <>
      <section className="lt-hero">
        <img
          src="/assets/v3/9start.jpg"
          alt=""
          className="lt-hero-media"
          aria-hidden="true"
        />
        <div className="lt-hero-scrim" aria-hidden="true" />
        <div className="lt-container lt-hero-content">
          <div className="lt-eyebrow lt-eyebrow--light">
            Communications Archive · {String(posts.length).padStart(2, '0')} Updates
          </div>
          <h1 className="lt-hero-title">News &amp; Social Activities</h1>
          <p className="lt-hero-sub">
            Official catalogue releases, engineering desk announcements, and company updates from Lotus Tubes (Lotus Impex), Mumbai.
          </p>
        </div>
      </section>

      <section style={{ padding: '44px 0 92px', background: '#ffffff' }}>
        <div className="lt-container">
          {/* Controls */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'end',
              justifyContent: 'space-between',
              gap: '16px',
              paddingBottom: '26px',
              marginBottom: '34px',
              borderBottom: '1px solid #dce1e7',
            }}
          >
            <div style={{ flex: '1 1 260px', maxWidth: '380px' }}>
              <label htmlFor="news-search" className="lt-field-label">Search Archive</label>
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#526071' }} />
                <input
                  id="news-search"
                  className="lt-input"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Search announcements..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      padding: '10px 14px',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      background: active ? '#071321' : '#f5f6f8',
                      color: active ? '#ffffff' : '#071321',
                      border: '1px solid',
                      borderColor: active ? '#071321' : '#dce1e7',
                      cursor: 'pointer',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}

              <select
                aria-label="Sort archive"
                className="lt-select"
                style={{ width: 'auto', padding: '10px 14px', fontSize: '12px', fontWeight: 600 }}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value === 'oldest' ? 'oldest' : 'newest')}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div style={{ border: '1px dashed #c5cdd4', background: '#f5f6f8', padding: '64px 24px', textAlign: 'center' }}>
              <h2 className="lt-display" style={{ fontSize: '40px', color: '#071321' }}>No Matching Updates</h2>
              <p style={{ color: '#526071', fontSize: '14px', margin: '10px 0 22px' }}>
                Reset the search or category filter to view all archived updates.
              </p>
              <button
                type="button"
                className="lt-btn lt-btn--navy"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('All');
                }}
              >
                Show All Updates
              </button>
            </div>
          ) : (
            <>
              {/* Lead Featured Article */}
              {leadPost && (
                <article
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                    border: '1px solid #071321',
                    background: '#071321',
                    color: '#ffffff',
                    marginBottom: '36px',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ aspectRatio: '16 / 10', overflow: 'hidden', background: '#101114' }}>
                    <img
                      src={leadPost.imageUrl || '/assets/v3/1start.jpg'}
                      alt={leadPost.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ padding: 'clamp(28px, 4vw, 48px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '24px' }}>
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', marginBottom: '14px', fontSize: '11px', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
                        <span style={{ padding: '4px 10px', background: '#d60061', color: '#fff', fontWeight: 700 }}>
                          Latest · {leadPost.category}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#c5cdd4' }}>
                          <Calendar size={12} />
                          {leadPost.date}
                        </span>
                      </div>
                      <h2 className="lt-display" style={{ fontSize: 'clamp(36px, 4vw, 56px)', color: '#ffffff', marginBottom: '14px' }}>
                        {leadPost.title}
                      </h2>
                      <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.65, color: 'rgba(235,241,249,0.82)' }}>
                        {leadPost.summary}
                      </p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                      <span style={{ fontSize: '12px', color: '#c5cdd4' }}>By {leadPost.author}</span>
                      <button
                        type="button"
                        onClick={() => setActivePost(leadPost)}
                        className="lt-btn lt-btn--pink"
                      >
                        Read Update
                      </button>
                    </div>
                  </div>
                </article>
              )}

              {/* Remaining Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '22px' }}>
                {gridPosts.map((post) => (
                  <article
                    key={post.id}
                    className="lt-card-lift"
                    style={{
                      background: '#ffffff',
                      border: '1px solid #dce1e7',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ aspectRatio: '16 / 10', overflow: 'hidden', background: '#071321' }}>
                      <img
                        src={post.imageUrl || '/assets/v3/1start.jpg'}
                        alt={post.title}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', gap: '18px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                          <span style={{ color: '#d60061' }}>{post.category}</span>
                          <span style={{ color: '#526071', fontVariantNumeric: 'tabular-nums' }}>{post.date}</span>
                        </div>
                        <h3 style={{ margin: '0 0 10px', fontSize: '20px', fontWeight: 700, lineHeight: 1.28, color: '#071321' }}>
                          {post.title}
                        </h3>
                        <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.6, color: '#526071' }}>
                          {post.summary}
                        </p>
                      </div>
                      <div style={{ paddingTop: '14px', borderTop: '1px solid #eef1f5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '12px', color: '#526071' }}>{post.author}</span>
                        <button
                          type="button"
                          onClick={() => setActivePost(post)}
                          className="lt-link-underline"
                          style={{ fontSize: '11px' }}
                        >
                          Read More
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div
            style={{
              marginTop: '48px',
              padding: '18px 22px',
              background: '#f5f6f8',
              borderLeft: '3px solid #071321',
              fontSize: '12.5px',
              color: '#526071',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <span>
              Feed status: <strong style={{ color: '#071321' }}>{isLive ? 'Connected to live backend API (/api/news)' : 'Displaying built-in archive snapshot'}</strong>
            </span>
            <span>Admin publishing via protected endpoints: POST / PATCH / DELETE /api/news</span>
          </div>
        </div>
      </section>

      {/* Article Reader Modal */}
      {activePost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePost.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePost(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(4, 11, 20, 0.8)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              width: 'min(760px, 100%)',
              maxHeight: '92dvh',
              overflowY: 'auto',
              background: '#ffffff',
              color: '#071321',
              border: '1px solid #dce1e7',
            }}
          >
            <div style={{ position: 'relative', aspectRatio: '21 / 9', background: '#071321', overflow: 'hidden' }}>
              <img
                src={activePost.imageUrl || '/assets/v3/1start.jpg'}
                alt={activePost.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close article"
                style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  width: 38,
                  height: 38,
                  background: '#071321',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.28)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: 'clamp(24px, 4vw, 42px)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '12px' }}>
                <span style={{ color: '#d60061' }}>{activePost.category}</span>
                <span style={{ color: '#526071' }}>{activePost.date}</span>
              </div>
              <h2 className="lt-display" style={{ fontSize: 'clamp(36px, 4.4vw, 56px)', color: '#071321', marginBottom: '10px' }}>
                {activePost.title}
              </h2>
              <div style={{ fontSize: '12.5px', color: '#526071', paddingBottom: '18px', borderBottom: '1px solid #dce1e7', marginBottom: '22px' }}>
                Published by <strong style={{ color: '#071321' }}>{activePost.author}</strong>
              </div>
              <p style={{ fontSize: '16px', fontWeight: 600, lineHeight: 1.6, color: '#071321', background: '#f5f6f8', padding: '16px 18px', borderLeft: '3px solid #d60061', margin: '0 0 20px' }}>
                {activePost.summary}
              </p>
              <div style={{ fontSize: '15px', lineHeight: 1.75, color: '#334155', whiteSpace: 'pre-line', marginBottom: '28px' }}>
                {activePost.content}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', paddingTop: '20px', borderTop: '1px solid #dce1e7' }}>
                <a
                  href={buildWhatsAppLink(`Hello Lotus Tubes, regarding your update: "${activePost.title}".`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lt-btn lt-btn--pink"
                >
                  <span>Enquire via WhatsApp</span>
                  <ArrowUpRight size={14} />
                </a>
                <button type="button" onClick={() => setActivePost(null)} className="lt-btn lt-btn--ghost-dark">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
