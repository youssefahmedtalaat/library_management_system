import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { DynamicIcon } from '../../utils/icons';
import { SafeImage, StorefrontBookCard } from './StorefrontLayout';
import { useSmartLink } from '../../hooks/useSmartLink';

/**
 * Animated number counter that counts up once on scroll into view
 * and respects `prefers-reduced-motion`.
 */
export function AnimatedCounter({ value = 0, prefix = '', suffix = '' }) {
  const target = Number(value) || 0;
  const isDecimal = !Number.isInteger(target);
  const [animatedVal, setAnimatedVal] = useState(null);
  const ref = useRef(null);
  const animatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || animatedRef.current || typeof IntersectionObserver === 'undefined') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || animatedRef.current) return;
        animatedRef.current = true;
        observer.disconnect();

        const duration = 900;
        const start = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = target * eased;
          if (progress < 1) {
            setAnimatedVal(isDecimal ? Number(current.toFixed(1)) : Math.round(current));
            requestAnimationFrame(tick);
          } else {
            setAnimatedVal(null);
          }
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, isDecimal]);

  const shown = animatedVal !== null ? animatedVal : target;

  return (
    <strong ref={ref} dir="ltr">
      {prefix}{shown.toLocaleString()}{suffix}
    </strong>
  );
}

/* ─── Section 2: Hero ─── */
function HeroSection({ hero, lang, t }) {
  const openLink = useSmartLink();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  if (!hero || (!hero.headline && !hero.imageUrl)) return null;

  const submitEmail = async (e) => {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.storefront.subscribeNewsletter({
        email: email.trim(),
        source: 'hero',
        locale: lang
      });
      setEmail('');
      setFeedback({
        ok: true,
        msg: res?.alreadySubscribed ? t('sf.alreadySubscribed') : t('sf.subscribedSuccess')
      });
    } catch (err) {
      setFeedback({ ok: false, msg: err?.message || t('common.error') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sf-hero-grid" aria-label="Hero">
      <div className="sf-hero-card">
        {hero.badge && (
          <span className="sf-hero-badge">
            <ShieldCheck size={15} />
            {hero.badge}
          </span>
        )}

        {hero.headline && <h1 className="sf-display-h1">{hero.headline}</h1>}
        {hero.subheadline && <p className="sf-hero-sub">{hero.subheadline}</p>}

        {(hero.primaryCtaLabel || hero.secondaryCtaLabel) && (
          <div className="sf-hero-ctas">
            {hero.primaryCtaLabel && (
              <button
                type="button"
                className="sf-btn sf-btn-blue"
                onClick={() => openLink(hero.primaryCtaLink)}
              >
                {hero.primaryCtaLabel}
              </button>
            )}
            {hero.secondaryCtaLabel && (
              <button
                type="button"
                className="sf-btn sf-btn-white"
                onClick={() => openLink(hero.secondaryCtaLink)}
              >
                {hero.secondaryCtaLabel}
              </button>
            )}
          </div>
        )}

        {hero.emailPlaceholder && (
          <div className="sf-hero-email-wrap">
            <form className="sf-pill-email-form" onSubmit={submitEmail}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={hero.emailPlaceholder}
                aria-label={hero.emailPlaceholder}
              />
              <button
                type="submit"
                className="sf-round-arrow-btn"
                disabled={busy}
                aria-label={t('ai.send')}
              >
                <ArrowRight size={17} className="sf-dir-arrow" />
              </button>
            </form>

            {feedback ? (
              <p
                className={`sf-feedback-msg ${feedback.ok ? '' : 'sf-feedback-err'}`}
                role="status"
              >
                {feedback.msg}
              </p>
            ) : (
              hero.helperText && <p className="sf-hero-helper">{hero.helperText}</p>
            )}
          </div>
        )}
      </div>

      <div className="sf-hero-right">
        <div className="sf-hero-media">
          <SafeImage
            src={hero.imageUrl}
            alt={hero.imageAlt || hero.headline || ''}
            width={680}
            height={460}
            loading="eager"
          />
        </div>

        {Array.isArray(hero.counters) && hero.counters.length > 0 && (
          <div className="sf-hero-stats-card">
            {hero.counters.map((cnt) => (
              <div key={cnt.id} className="sf-hero-stat-item">
                <AnimatedCounter value={cnt.value} prefix={cnt.prefix} suffix={cnt.suffix} />
                <span>{cnt.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── Section 3: Catalog Category Row ─── */
function CategoriesSection({ categories }) {
  const navigate = useNavigate();
  if (!Array.isArray(categories) || categories.length === 0) return null;

  return (
    <section aria-label="Book Categories">
      <div className="sf-cat-grid">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className="sf-cat-card"
            onClick={() => navigate(`/catalog?category=${encodeURIComponent(cat.slug)}`)}
          >
            {cat.imageUrl ? (
              <img
                src={cat.imageUrl}
                alt={cat.name}
                width={48}
                height={48}
                loading="lazy"
                className="sf-cat-img"
              />
            ) : (
              <span className="sf-cat-icon">
                <DynamicIcon name={cat.icon || 'BookOpen'} size={30} strokeWidth={1.5} />
              </span>
            )}
            <span>{cat.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ─── Section 4: Image Showcase Mosaic (Left Slider + Right 2 Stacked) ─── */
function ShowcaseSection({ showcase, lang, t }) {
  const openLink = useSmartLink();
  const slides = showcase?.leftSlider?.length
    ? showcase.leftSlider
    : showcase?.items?.slice(0, 1) || [];
  const rightTop = showcase?.rightTop || showcase?.items?.[1] || null;
  const rightBottom = showcase?.rightBottom || showcase?.items?.[2] || null;

  const [slideIdx, setSlideIdx] = useState(0);

  if (slides.length === 0 && !rightTop && !rightBottom) return null;

  const currentSlide = slides[slideIdx % Math.max(1, slides.length)] || slides[0];
  const prevSlide = () => setSlideIdx((i) => (i - 1 + slides.length) % slides.length);
  const nextSlide = () => setSlideIdx((i) => (i + 1) % slides.length);

  const PrevIcon = lang === 'ar' ? ChevronRight : ChevronLeft;
  const NextIcon = lang === 'ar' ? ChevronLeft : ChevronRight;

  return (
    <section className="sf-mosaic-grid" aria-label="Library Showcase">
      {currentSlide && (
        <div className="sf-mosaic-slider">
          <SafeImage
            src={currentSlide.imageUrl}
            alt={currentSlide.alt || currentSlide.title || ''}
            width={720}
            height={520}
            className="sf-mosaic-slide-img"
          />

          {slides.length > 1 && (
            <>
              <button
                type="button"
                className="sf-slider-arrow sf-slider-prev"
                onClick={prevSlide}
                aria-label={t('sf.prevSlide')}
              >
                <PrevIcon size={18} />
              </button>
              <button
                type="button"
                className="sf-slider-arrow sf-slider-next"
                onClick={nextSlide}
                aria-label={t('sf.nextSlide')}
              >
                <NextIcon size={18} />
              </button>
            </>
          )}

          {currentSlide.title && (
            <button
              type="button"
              className="sf-mosaic-caption"
              style={{ border: 0, cursor: currentSlide.linkUrl ? 'pointer' : 'default' }}
              onClick={() => currentSlide.linkUrl && openLink(currentSlide.linkUrl)}
            >
              <span>{currentSlide.title}</span>
              {slides.length > 1 && (
                <small dir="ltr">
                  {(slideIdx % slides.length) + 1} / {slides.length}
                </small>
              )}
            </button>
          )}
        </div>
      )}

      {(rightTop || rightBottom) && (
        <div className="sf-mosaic-stack">
          {rightTop && (
            <div
              className="sf-mosaic-stack-card"
              onClick={() => rightTop.linkUrl && openLink(rightTop.linkUrl)}
            >
              <SafeImage
                src={rightTop.imageUrl}
                alt={rightTop.alt || rightTop.title || ''}
                width={680}
                height={260}
              />
              {rightTop.title && <span className="sf-mosaic-caption">{rightTop.title}</span>}
            </div>
          )}

          {rightBottom && (
            <div
              className="sf-mosaic-stack-card"
              onClick={() => rightBottom.linkUrl && openLink(rightBottom.linkUrl)}
            >
              <SafeImage
                src={rightBottom.imageUrl}
                alt={rightBottom.alt || rightBottom.title || ''}
                width={680}
                height={260}
              />
              {rightBottom.title && <span className="sf-mosaic-caption">{rightBottom.title}</span>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ─── Section 5: New Arrivals (4 columns x 2 rows) ─── */
function NewArrivalsSection({
  newArrivals,
  lang,
  t,
  savedIds,
  cartIds,
  onToggleSave,
  onDetails,
  onReserve,
  onAddToCart
}) {
  const navigate = useNavigate();
  const books = newArrivals?.books || [];
  if (books.length === 0) return null;

  return (
    <section aria-label={newArrivals.heading || 'New Arrivals'}>
      <div className="sf-section-bar">
        <div>
          {newArrivals.heading && <h2 className="sf-section-h2">{newArrivals.heading}</h2>}
          {newArrivals.sub && <p style={{ marginTop: 6 }}>{newArrivals.sub}</p>}
        </div>
        <button
          type="button"
          className="sf-btn sf-btn-sm sf-btn-white"
          onClick={() => navigate('/catalog')}
        >
          {t('common.viewAll')}
        </button>
      </div>

      <div className="sf-arrivals-grid">
        {books.slice(0, 8).map((book) => (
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
    </section>
  );
}

/* ─── Section 6: Promo Banner ─── */
function PromoBannerSection({ promoBanner }) {
  const openLink = useSmartLink();
  const [imgFailed, setImgFailed] = useState(false);

  if (!promoBanner || (!promoBanner.headline && !promoBanner.imageUrl)) return null;

  return (
    <section className="sf-promo-banner" aria-label={promoBanner.headline || 'Promotion'}>
      {promoBanner.imageUrl && !imgFailed && (
        <img
          src={promoBanner.imageUrl}
          alt={promoBanner.imageAlt || promoBanner.headline || ''}
          className="sf-promo-bg"
          width={1300}
          height={380}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      )}
      <div className="sf-promo-scrim" />

      <div className="sf-promo-content">
        {promoBanner.headline && <h2>{promoBanner.headline}</h2>}
        {promoBanner.subtext && <p>{promoBanner.subtext}</p>}
        {promoBanner.ctaLabel && (
          <button
            type="button"
            className="sf-btn"
            onClick={() => openLink(promoBanner.ctaLink)}
          >
            {promoBanner.ctaLabel}
          </button>
        )}
      </div>
    </section>
  );
}

/* ─── Section 7: Your Library, Reimagined (Tabs + Image + 4 Counters) ─── */
function ReimaginedSection({ reimagined }) {
  const tabs = reimagined?.tabs || [];
  const counters = reimagined?.counters || [];
  const [activeIdx, setActiveIdx] = useState(0);

  if (!reimagined || (!reimagined.heading && tabs.length === 0 && counters.length === 0)) {
    return null;
  }

  const activeTab = tabs[activeIdx] || tabs[0] || null;
  const activeImg = activeTab?.imageUrl || reimagined.imageUrl || '';
  const activeAlt = activeTab?.imageAlt || reimagined.imageAlt || reimagined.heading || '';

  return (
    <section aria-label={reimagined.heading || 'Library Features'}>
      {(reimagined.heading || reimagined.intro) && (
        <div className="sf-split-header">
          {reimagined.heading && <h2 className="sf-section-h2">{reimagined.heading}</h2>}
          {reimagined.intro && <p>{reimagined.intro}</p>}
        </div>
      )}

      {tabs.length > 0 && (
        <div className="sf-tabs-row" role="tablist" aria-label={reimagined.heading || 'Library capabilities'}>
          {tabs.map((tab, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={tab.id}
                id={`sf-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="sf-reimagined-panel"
                className={`sf-feature-tab ${selected ? 'active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                <span className="sf-tab-icon-box">
                  <DynamicIcon name={tab.icon || 'BookOpen'} size={18} />
                </span>
                <span className="sf-tab-copy">
                  <strong>{tab.title}</strong>
                  {tab.subtitle && <small>{tab.subtitle}</small>}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {activeImg && (
        <div
          id="sf-reimagined-panel"
          role="tabpanel"
          aria-labelledby={activeTab ? `sf-tab-${activeTab.id}` : undefined}
          className="sf-reimagined-stage"
        >
          <SafeImage src={activeImg} alt={activeAlt} width={1300} height={500} />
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
    </section>
  );
}

/* ─── Section 8: FAQ Accordion (First Item Open by Default) ─── */
function FaqSection({ faq }) {
  const openLink = useSmartLink();
  const items = faq?.items || [];
  const [openIdx, setOpenIdx] = useState(0);

  if (items.length === 0) return null;

  return (
    <section className="sf-faq-layout" id="faq" aria-label={faq.heading || 'FAQ'}>
      <div className="sf-faq-left">
        {faq.heading && <h2 className="sf-section-h2">{faq.heading}</h2>}
        {faq.ctaLabel && (
          <button
            type="button"
            className="sf-btn sf-btn-dark"
            onClick={() => openLink(faq.ctaLink)}
          >
            {faq.ctaLabel}
          </button>
        )}
      </div>

      <div className="sf-faq-list">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          const panelId = `sf-faq-panel-${item.id}`;
          const btnId = `sf-faq-btn-${item.id}`;
          return (
            <div key={item.id} className="sf-faq-item">
              <button
                id={btnId}
                type="button"
                className="sf-faq-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              >
                <span>{item.question}</span>
                <span className="sf-faq-icon" aria-hidden="true">
                  {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                </span>
              </button>
              {isOpen && (
                <div id={panelId} role="region" aria-labelledby={btnId} className="sf-faq-answer">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ─── Section 9: What Our Members Say (Approved Reviews + Submit Modal) ─── */
function ReviewsSection({ reviews, currentUser, t, onToast }) {
  const items = reviews?.items || [];
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    memberName: currentUser?.name || '',
    memberRole: '',
    rating: 5,
    quote: ''
  });
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0 && !reviews?.heading) return null;

  const hasExplicitFeatured = items.some((r) => r.isFeatured);

  const submitReview = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.storefront.submitReview({
        memberName: form.memberName || currentUser?.name || '',
        memberRole: form.memberRole,
        rating: form.rating,
        quote: form.quote
      });
      setModalOpen(false);
      setForm({ memberName: currentUser?.name || '', memberRole: '', rating: 5, quote: '' });
      onToast(t('sf.reviewSubmittedPending'));
    } catch (err) {
      onToast(err?.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label={reviews.heading || 'Testimonials'}>
      <div className="sf-split-header">
        <div>
          {reviews.heading && <h2 className="sf-section-h2">{reviews.heading}</h2>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'flex-start' }}>
          {reviews.intro && <p>{reviews.intro}</p>}
          <button
            type="button"
            className="sf-btn sf-btn-sm sf-btn-white"
            onClick={() => {
              setForm((f) => ({ ...f, memberName: currentUser?.name || f.memberName }));
              setModalOpen(true);
            }}
          >
            <MessageSquarePlus size={15} />
            {t('sf.shareReview')}
          </button>
        </div>
      </div>

      {items.length > 0 && (
        <div className="sf-reviews-grid">
          {items.slice(0, 3).map((rev, idx) => {
            const highlighted = hasExplicitFeatured ? rev.isFeatured : idx === 0;
            return (
              <article
                key={rev.id}
                className={`sf-review-card ${highlighted ? 'sf-review-featured' : ''}`}
              >
                <div className="sf-review-stars" aria-label={`${rev.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={15}
                      fill={n <= rev.rating ? 'currentColor' : 'none'}
                    />
                  ))}
                </div>

                <blockquote className="sf-review-quote">“{rev.quote}”</blockquote>

                <div className="sf-review-author">
                  {rev.avatarUrl ? (
                    <img
                      src={rev.avatarUrl}
                      alt={rev.memberName}
                      width={38}
                      height={38}
                      loading="lazy"
                      className="sf-review-avatar"
                    />
                  ) : (
                    <span className="sf-review-avatar sf-review-initials">
                      {(rev.memberName || 'M').charAt(0)}
                    </span>
                  )}
                  <div>
                    <strong>{rev.memberName}</strong>
                    {rev.memberRole && <small>{rev.memberRole}</small>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setModalOpen(false)}>
          <form className="book-modal" onSubmit={submitReview}>
            <div className="modal-head">
              <div>
                <MessageSquarePlus />
                <h2>{t('sf.shareReview')}</h2>
              </div>
              <button type="button" className="btn btn-ghost icon-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <label className="form-group">
                <span>{t('login.fullName')}</span>
                <input
                  required
                  minLength={2}
                  value={form.memberName}
                  onChange={(e) => setForm({ ...form, memberName: e.target.value })}
                />
              </label>
              <label className="form-group">
                <span>{t('sf.memberRoleOptional')}</span>
                <input
                  value={form.memberRole}
                  onChange={(e) => setForm({ ...form, memberRole: e.target.value })}
                />
              </label>
              <label className="form-group">
                <span>{t('modal.rateThis')}</span>
                <select
                  value={form.rating}
                  onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} ★</option>
                  ))}
                </select>
              </label>
              <label className="form-group">
                <span>{t('modal.reviewPlaceholder')}</span>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  style={{ padding: 10, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)' }}
                  value={form.quote}
                  onChange={(e) => setForm({ ...form, quote: e.target.value })}
                />
              </label>
            </div>
            <div className="modal-footer">
              <span />
              <div>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <CheckCircle2 size={16} />
                  {submitting ? t('common.processing') : t('modal.submitReview')}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

/* ─── Section 10: Reading Lists & Library News ─── */
function NewsSection({ news, t }) {
  const openLink = useSmartLink();
  const navigate = useNavigate();
  const items = news?.items || [];
  if (items.length === 0) return null;

  return (
    <section aria-label={news.heading || 'Library News'}>
      <div className="sf-section-bar">
        <div>
          {news.heading && <h2 className="sf-section-h2">{news.heading}</h2>}
          {news.sub && <p style={{ marginTop: 6 }}>{news.sub}</p>}
        </div>
        <button
          type="button"
          className="sf-btn sf-btn-sm sf-btn-white"
          onClick={() => navigate('/news')}
        >
          {t('common.viewAll')}
        </button>
      </div>

      <div className="sf-news-grid">
        {items.slice(0, 3).map((post) => (
          <article
            key={post.id}
            className="sf-news-card"
            onClick={() => openLink(post.linkUrl || `/news?post=${post.slug}`)}
          >
            <div className="sf-news-thumb">
              <SafeImage
                src={post.imageUrl}
                alt={post.imageAlt || post.title}
                width={520}
                height={325}
              />
            </div>
            <h3>{post.title}</h3>
            <p>{post.excerpt}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ─── Main Homepage Component (Dynamic Section Ordering & Skeletons) ─── */
export default function HomePage({
  storefront,
  loading,
  lang,
  t,
  currentUser,
  savedIds,
  cartIds,
  onToggleSave,
  onDetails,
  onReserve,
  onAddToCart,
  onToast
}) {
  if (loading && !storefront) {
    return (
      <main className="sf-main">
        <div className="sf-container sf-sections-flow">
          <div className="sf-hero-grid">
            <div className="sf-skeleton" style={{ minHeight: 460 }} />
            <div className="sf-skeleton" style={{ minHeight: 460 }} />
          </div>
          <div className="sf-cat-grid">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="sf-skeleton" style={{ height: 138 }} />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (!storefront) return null;

  const enabledSections = (storefront.sections || []).filter((s) => s.enabled);

  const renderSection = (key) => {
    switch (key) {
      case 'hero':
        return <HeroSection key="hero" hero={storefront.hero} lang={lang} t={t} />;
      case 'categories':
        return <CategoriesSection key="categories" categories={storefront.categories} />;
      case 'showcase':
        return <ShowcaseSection key="showcase" showcase={storefront.showcase} lang={lang} t={t} />;
      case 'new_arrivals':
        return (
          <NewArrivalsSection
            key="new_arrivals"
            newArrivals={storefront.newArrivals}
            lang={lang}
            t={t}
            savedIds={savedIds}
            cartIds={cartIds}
            onToggleSave={onToggleSave}
            onDetails={onDetails}
            onReserve={onReserve}
            onAddToCart={onAddToCart}
          />
        );
      case 'promo_banner':
        return <PromoBannerSection key="promo_banner" promoBanner={storefront.promoBanner} />;
      case 'reimagined':
        return <ReimaginedSection key="reimagined" reimagined={storefront.reimagined} />;
      case 'faq':
        return <FaqSection key="faq" faq={storefront.faq} />;
      case 'reviews':
        return (
          <ReviewsSection
            key="reviews"
            reviews={storefront.reviews}
            currentUser={currentUser}
            t={t}
            onToast={onToast}
          />
        );
      case 'news':
        return <NewsSection key="news" news={storefront.news} t={t} />;
      default:
        return null;
    }
  };

  return (
    <main className="sf-main">
      <div className="sf-container sf-sections-flow">
        {enabledSections.map((sec) => renderSection(sec.key))}
      </div>
    </main>
  );
}
