import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Filter,
  Heart,
  Mail,
  MapPin,
  Minus,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { DynamicIcon } from '../../utils/icons';
import { SafeImage, StorefrontBookCard } from './StorefrontLayout';
import { AnimatedCounter } from './HomePage';

/* ==========================================================================
   1. Public Catalog Page (/catalog)
   ========================================================================== */

export function CatalogPage({
  books,
  categories = [],
  lang,
  t,
  savedIds,
  cartIds,
  onToggleSave,
  onDetails,
  onReserve,
  onAddToCart,
  onAI
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const catParam = searchParams.get('category') || '';

  const [availability, setAvailability] = useState('all');

  const updateParam = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const activeCategoryObj = useMemo(
    () =>
      categories.find(
        (c) =>
          c.slug === catParam ||
          String(c.id) === catParam ||
          c.name === catParam ||
          c.nameAr === catParam ||
          c.nameEn === catParam
      ) || null,
    [categories, catParam]
  );

  const filteredBooks = useMemo(() => {
    const q = qParam.trim().toLowerCase();
    return books.filter((b) => {
      if (b.is_visible === false) return false;

      if (catParam) {
        const matchesCat =
          b.categorySlug === catParam ||
          (activeCategoryObj &&
            (b.category_ids?.includes(activeCategoryObj.id) ||
              b.categoryAr === activeCategoryObj.nameAr ||
              b.categoryEn === activeCategoryObj.nameEn ||
              b.category === activeCategoryObj.name)) ||
          b.category === catParam ||
          b.categoryAr === catParam ||
          b.categoryEn === catParam;
        if (!matchesCat) return false;
      }

      if (availability === 'available' && Number(b.available) <= 0) return false;
      if (availability === 'borrowed' && Number(b.available) > 0) return false;

      if (!q) return true;
      return `${b.title} ${b.titleAr} ${b.titleEn} ${b.author} ${b.authorAr} ${b.authorEn} ${b.isbn} ${b.category} ${b.categoryAr} ${b.categoryEn}`
        .toLowerCase()
        .includes(q);
    });
  }, [books, qParam, catParam, activeCategoryObj, availability]);

  const clearFilters = () => {
    setAvailability('all');
    setSearchParams({}, { replace: true });
  };

  return (
    <main className="sf-main">
      <div className="sf-container">
        <div className="sf-page-hero">
          <h1 className="sf-display-h1">
            {activeCategoryObj ? activeCategoryObj.name : t('nav.catalog')}
          </h1>
          <p>
            {activeCategoryObj?.description || t('catalog.shelfNote')}
          </p>
        </div>

        {/* Search & Availability Toolbar */}
        <div className="sf-catalog-toolbar">
          <div className="sf-search-form" style={{ maxWidth: '100%', margin: 0 }}>
            <Search size={18} />
            <input
              value={qParam}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder={t('catalog.searchPlaceholder')}
              aria-label={t('common.search')}
            />
            {qParam && (
              <button
                type="button"
                className="sf-icon-btn"
                onClick={() => updateParam('q', '')}
                aria-label={t('common.close')}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <select
            className="adm-input"
            style={{ borderRadius: 999, paddingInline: 18, minWidth: 180 }}
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            aria-label={t('catalog.allBooks')}
          >
            <option value="all">{t('catalog.allBooks')}</option>
            <option value="available">{t('catalog.availableNow')}</option>
            <option value="borrowed">{t('catalog.borrowedNow')}</option>
          </select>

          <button type="button" className="sf-btn sf-btn-white" onClick={clearFilters}>
            <Filter size={15} />
            {t('catalog.resetFilters')}
          </button>
        </div>

        {/* Dynamic Category Filter Pills */}
        {categories.length > 0 && (
          <div className="sf-cat-pills-bar" role="navigation" aria-label="Catalog categories">
            <button
              type="button"
              className={`sf-filter-pill ${!catParam ? 'active' : ''}`}
              onClick={() => updateParam('category', '')}
            >
              {t('catalog.allCategories')}
            </button>
            {categories.map((cat) => {
              const active = catParam === cat.slug || activeCategoryObj?.id === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`sf-filter-pill ${active ? 'active' : ''}`}
                  onClick={() => updateParam('category', active ? '' : cat.slug)}
                >
                  <DynamicIcon name={cat.icon || 'BookOpen'} size={15} />
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Results Grid */}
        {filteredBooks.length > 0 ? (
          <div className="sf-arrivals-grid">
            {filteredBooks.map((book) => (
              <StorefrontBookCard
                key={book.id}
                book={book}
                lang={lang}
                t={t}
                isSaved={savedIds.has(Number(book.id))}
                inCart={cartIds.has(book.id) || cartIds.has(book.isbn)}
                onToggleSave={onToggleSave}
                onDetails={onDetails}
                onReserve={onReserve}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="empty">
            <span><BookOpen /></span>
            <h2>{t('catalog.emptyTitle')}</h2>
            <p>{t('catalog.emptyDesc')}</p>
            <div>
              <button type="button" className="sf-btn sf-btn-white" onClick={clearFilters}>
                {t('catalog.clearFilters')}
              </button>
              <button type="button" className="sf-btn sf-btn-blue" onClick={() => onAI(qParam)}>
                <Sparkles size={15} />
                {t('catalog.aiSearch')}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

/* ==========================================================================
   2. About Page (/about)
   ========================================================================== */

export function AboutPage({ storefront, t }) {
  const navigate = useNavigate();
  const about = storefront?.about || {};
  const reimagined = storefront?.reimagined || {};
  const counters = reimagined.counters || [];
  const tabs = reimagined.tabs || [];

  return (
    <main className="sf-main">
      <div className="sf-container sf-sections-flow">
        <div className="sf-hero-grid">
          <div className="sf-hero-card" style={{ alignItems: 'flex-start', textAlign: 'start' }}>
            {about.headline && <h1 className="sf-display-h1">{about.headline}</h1>}
            {about.body && <p className="sf-hero-sub" style={{ maxWidth: '100%' }}>{about.body}</p>}
            <div className="sf-hero-ctas">
              <button type="button" className="sf-btn sf-btn-blue" onClick={() => navigate('/catalog')}>
                {t('nav.catalog')}
              </button>
              <button type="button" className="sf-btn sf-btn-white" onClick={() => navigate('/contact')}>
                {storefront?.faq?.ctaLabel || t('sf.contactUs')}
              </button>
            </div>
          </div>

          <div className="sf-hero-media">
            <SafeImage
              src={reimagined.imageUrl || storefront?.hero?.imageUrl}
              alt={reimagined.imageAlt || about.headline || ''}
              width={680}
              height={460}
            />
          </div>
        </div>

        {tabs.length > 0 && (
          <div className="sf-tabs-row">
            {tabs.map((tab) => (
              <div key={tab.id} className="sf-feature-tab active">
                <span className="sf-tab-icon-box">
                  <DynamicIcon name={tab.icon || 'BookOpen'} size={18} />
                </span>
                <span className="sf-tab-copy">
                  <strong>{tab.title}</strong>
                  {tab.subtitle && <small>{tab.subtitle}</small>}
                </span>
              </div>
            ))}
          </div>
        )}

        {counters.length > 0 && (
          <div className="sf-counters-strip">
            {counters.map((cnt) => (
              <div key={cnt.id} className="sf-big-counter">
                <AnimatedCounter value={cnt.value} prefix={cnt.prefix} suffix={cnt.suffix} />
                <span>{cnt.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

/* ==========================================================================
   3. Reading Lists & Library News Page (/news)
   ========================================================================== */

export function NewsPage({ storefront, lang, t }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const postSlug = searchParams.get('post') || '';
  const [posts, setPosts] = useState(storefront?.news?.items || []);

  useEffect(() => {
    let active = true;
    api.storefront
      .getNews(lang)
      .then((res) => {
        if (active && Array.isArray(res)) setPosts(res);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [lang]);

  const selectedPost = posts.find((p) => p.slug === postSlug) || null;

  return (
    <main className="sf-main">
      <div className="sf-container">
        <div className="sf-page-hero">
          <h1 className="sf-display-h1">{storefront?.news?.heading || 'News'}</h1>
          {storefront?.news?.sub && <p>{storefront.news.sub}</p>}
        </div>

        {selectedPost && (
          <article className="sf-legal-prose" style={{ marginBottom: 36 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
              <div>
                <h2 className="sf-section-h2">{selectedPost.title}</h2>
                {selectedPost.publishedAt && (
                  <small style={{ color: 'var(--sf-text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
                    <Calendar size={14} />
                    {String(selectedPost.publishedAt).slice(0, 10)}
                  </small>
                )}
              </div>
              <button
                type="button"
                className="sf-btn sf-btn-sm sf-btn-white"
                onClick={() => setSearchParams({}, { replace: true })}
              >
                <X size={15} />
                {t('common.close')}
              </button>
            </div>

            {selectedPost.imageUrl && (
              <div className="sf-reimagined-stage" style={{ height: 340, marginBlock: 12 }}>
                <SafeImage src={selectedPost.imageUrl} alt={selectedPost.imageAlt || selectedPost.title} />
              </div>
            )}

            <p style={{ fontWeight: 600 }}>{selectedPost.excerpt}</p>
            {selectedPost.body &&
              selectedPost.body.split('\n').map((para, idx) => (
                para.trim() ? <p key={idx} style={{ color: 'var(--sf-text-muted)' }}>{para}</p> : null
              ))}
          </article>
        )}

        <div className="sf-news-grid">
          {posts.map((post) => (
            <article
              key={post.id}
              className="sf-news-card"
              onClick={() => setSearchParams({ post: post.slug })}
            >
              <div className="sf-news-thumb">
                <SafeImage src={post.imageUrl} alt={post.imageAlt || post.title} width={520} height={325} />
              </div>
              <h3>{post.title}</h3>
              <p>{post.excerpt}</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

/* ==========================================================================
   4. Contact & Support Page (/contact)
   ========================================================================== */

export function ContactPage({ storefront, t, onAI }) {
  const contact = storefront?.footer?.contact || {};
  const faq = storefront?.faq || {};
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <main className="sf-main">
      <div className="sf-container">
        <div className="sf-page-hero">
          <h1 className="sf-display-h1">{t('sf.contactUs')}</h1>
          <p>{contact.hours}</p>
        </div>

        <div className="sf-contact-grid">
          {contact.phone && (
            <div className="sf-info-card">
              <Phone size={22} style={{ color: 'var(--sf-accent)' }} />
              <strong>{t('sf.supportService')}</strong>
              <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} dir="ltr" style={{ color: 'var(--sf-text)' }}>
                {contact.phone}
              </a>
            </div>
          )}

          {contact.email && (
            <div className="sf-info-card">
              <Mail size={22} style={{ color: 'var(--sf-accent)' }} />
              <strong>{t('login.email')}</strong>
              <a href={`mailto:${contact.email}`} dir="ltr" style={{ color: 'var(--sf-text)' }}>
                {contact.email}
              </a>
            </div>
          )}

          {contact.address && (
            <div className="sf-info-card">
              <MapPin size={22} style={{ color: 'var(--sf-accent)' }} />
              <strong>{t('modal.location')}</strong>
              <span style={{ color: 'var(--sf-text-muted)' }}>{contact.address}</span>
            </div>
          )}
        </div>

        <div className="sf-page-hero" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
          <div>
            <h2 className="sf-section-h2">{t('ai.title')}</h2>
            <p>{t('ai.sub')}</p>
          </div>
          <button type="button" className="sf-btn sf-btn-blue" onClick={() => onAI()}>
            <Sparkles size={16} />
            {t('nav.assistant')}
          </button>
        </div>

        {Array.isArray(faq.items) && faq.items.length > 0 && (
          <section className="sf-faq-layout" id="faq" style={{ marginTop: 48 }}>
            <div className="sf-faq-left">
              <h2 className="sf-section-h2">{faq.heading}</h2>
            </div>
            <div className="sf-faq-list">
              {faq.items.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={item.id} className="sf-faq-item">
                    <button
                      type="button"
                      className="sf-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    >
                      <span>{item.question}</span>
                      <span className="sf-faq-icon">{isOpen ? <Minus size={16} /> : <Plus size={16} />}</span>
                    </button>
                    {isOpen && <div className="sf-faq-answer">{item.answer}</div>}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

/* ==========================================================================
   5. Saved Books / Wishlist Page (/saved)
   ========================================================================== */

export function SavedBooksPage({
  savedBooks = [],
  books = [],
  lang,
  t,
  savedIds,
  cartIds,
  onToggleSave,
  onClearSaved,
  onDetails,
  onReserve,
  onAddToCart
}) {
  const navigate = useNavigate();

  // Hydrate saved items with latest live availability if present in `books`
  const hydrated = savedBooks.map(
    (saved) => books.find((b) => Number(b.id) === Number(saved.id)) || saved
  );

  return (
    <main className="sf-main">
      <div className="sf-container">
        <div className="sf-page-hero" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 className="sf-display-h1">{t('sf.savedBooks')}</h1>
            <p>{t('sf.savedBooksSub')}</p>
          </div>
          {hydrated.length > 0 && (
            <button type="button" className="sf-btn sf-btn-white" onClick={onClearSaved}>
              <Trash2 size={15} />
              {t('cart.clear')}
            </button>
          )}
        </div>

        {hydrated.length > 0 ? (
          <div className="sf-arrivals-grid">
            {hydrated.map((book) => (
              <StorefrontBookCard
                key={book.id}
                book={book}
                lang={lang}
                t={t}
                isSaved={savedIds.has(Number(book.id))}
                inCart={cartIds.has(book.id) || cartIds.has(book.isbn)}
                onToggleSave={onToggleSave}
                onDetails={onDetails}
                onReserve={onReserve}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="empty">
            <span><Heart /></span>
            <h2>{t('sf.savedEmptyTitle')}</h2>
            <p>{t('sf.savedEmptyDesc')}</p>
            <div>
              <button type="button" className="sf-btn sf-btn-blue" onClick={() => navigate('/catalog')}>
                <BookOpen size={16} />
                {t('cart.browse')}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

/* ==========================================================================
   6. Legal / Policy Pages (/terms & /privacy) — Safe Plain-Text Rendering
   ========================================================================== */

export function LegalPage({ title, content }) {
  const paragraphs = String(content || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <main className="sf-main">
      <div className="sf-container">
        <div className="sf-page-hero">
          <h1 className="sf-display-h1">{title}</h1>
        </div>
        <article className="sf-legal-prose">
          {paragraphs.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </article>
      </div>
    </main>
  );
}
