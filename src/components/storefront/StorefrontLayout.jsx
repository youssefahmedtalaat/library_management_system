import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  Image as ImageIcon,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Sun,
  X
} from 'lucide-react';
import { api } from '../../services/api';
import { useSmartLink } from '../../hooks/useSmartLink';

/**
 * Safe image component that renders a clean library placeholder if the URL
 * is empty or fails to load, preventing broken image icons.
 */
export function SafeImage({
  src,
  alt = '',
  width = 800,
  height = 600,
  className = '',
  loading = 'lazy'
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={`sf-media-placeholder ${className}`} role="img" aria-label={alt || 'Library image'}>
        <ImageIcon size={28} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

/**
 * Shared modern Book Card used across Homepage "New Arrivals", Catalog, and Saved Books.
 */
export function StorefrontBookCard({
  book,
  lang,
  t,
  isSaved,
  inCart,
  onToggleSave,
  onDetails,
  onReserve,
  onAddToCart
}) {
  const title = lang === 'ar' ? (book.titleAr || book.title) : (book.titleEn || book.title);
  const author = lang === 'ar' ? (book.authorAr || book.author) : (book.authorEn || book.author);
  const available = Number(book.available ?? 0);
  const reserved = Number(book.reserved ?? 0);
  const statusKey = available > 0 ? 'available' : reserved > 0 ? 'reserved' : 'borrowed';

  const statusLabel =
    statusKey === 'available'
      ? t('status.available')
      : statusKey === 'reserved'
        ? t('status.reserved')
        : t('status.borrowed');

  return (
    <article className="sf-book-card">
      <div className="sf-book-thumb" onClick={() => onDetails(book)}>
        <SafeImage src={book.cover} alt={title} width={420} height={460} />

        <span className={`sf-avail-pill sf-avail-${statusKey}`}>{statusLabel}</span>

        <button
          type="button"
          className={`sf-save-heart ${isSaved ? 'saved' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(book);
          }}
          aria-label={isSaved ? t('sf.removeSaved') : t('sf.saveBook')}
          title={isSaved ? t('sf.removeSaved') : t('sf.saveBook')}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="sf-book-meta-row">
        <span className="sf-book-author">{author}</span>
        <span className="sf-book-rating">
          <Star size={14} fill="currentColor" />
          {Number(book.rating || 0).toFixed(1)}
        </span>
      </div>

      <button type="button" className="sf-book-title-btn" onClick={() => onDetails(book)}>
        {title}
      </button>

      <div className="sf-book-actions">
        <button
          type="button"
          className={`sf-btn sf-btn-sm ${available > 0 ? 'sf-btn-blue' : 'sf-btn-white'}`}
          onClick={() => onReserve(book)}
        >
          {available > 0 ? <BookmarkCheck size={15} /> : <Clock size={15} />}
          {available > 0 ? t('sf.borrowAction') : t('sf.reserveAction')}
        </button>

        <button
          type="button"
          className="sf-icon-btn"
          style={{ border: '1px solid var(--sf-border-strong)' }}
          onClick={() => onAddToCart(book)}
          disabled={inCart}
          aria-label={inCart ? t('book.inCart') : t('book.addToCart')}
          title={inCart ? t('book.inCart') : t('book.addToCart')}
        >
          {inCart ? <CheckCircle2 size={16} /> : <ShoppingCart size={16} />}
        </button>
      </div>
    </article>
  );
}

/**
 * Section 1: Public Storefront Navbar
 */
export function StorefrontNavbar({
  storefront,
  lang,
  setLang,
  dark,
  setDark,
  t,
  currentUser,
  onLogout,
  onAI,
  onCart,
  cartCount = 0,
  loanCount = 0,
  savedCount = 0
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const openLink = useSmartLink();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoBroken, setLogoBroken] = useState(false);

  const brand = storefront?.brand || {};
  const navItems = storefront?.navItems || [];

  const isRouteActive = (itemPath) => {
    const base = itemPath.split('?')[0];
    if (base === '/') return location.pathname === '/';
    return location.pathname.startsWith(base);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog');
  };

  return (
    <header className="sf-header">
      <div className="sf-container sf-nav-bar">
        {/* Brand Logo (Left in LTR, Right in RTL via flex logical flow) */}
        <button
          type="button"
          className="sf-brand"
          onClick={() => { navigate('/'); setMobileOpen(false); }}
        >
          {brand.logoUrl && !logoBroken ? (
            <img
              src={brand.logoUrl}
              alt={brand.logoAlt || brand.name || 'Logo'}
              className="sf-brand-logo-img"
              onError={() => setLogoBroken(true)}
            />
          ) : (
            <span className="sf-brand-mark">
              <BookOpen size={19} />
            </span>
          )}
          {brand.name && (
            <span className="sf-brand-text">
              <strong>{brand.name}</strong>
              {brand.tagline && <small>{brand.tagline}</small>}
            </span>
          )}
        </button>

        {/* Center Pill Navigation Links + Search Trigger */}
        {navItems.length > 0 && (
          <nav className="sf-nav-pills" aria-label="Main Navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sf-nav-pill ${isRouteActive(item.path) ? 'active' : ''}`}
                onClick={() => openLink(item.path)}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className="sf-icon-btn"
              style={{ width: 34, height: 34 }}
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t('common.search')}
              title={t('common.search')}
            >
              <Search size={16} />
            </button>
          </nav>
        )}

        {/* Right Side Action Cluster */}
        <div className="sf-nav-actions">
          <button
            type="button"
            className="sf-icon-btn sf-mobile-only-icon"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={t('common.search')}
            title={t('common.search')}
          >
            <Search size={18} />
          </button>

          {/* Saved Books (Wishlist) */}
          <button
            type="button"
            className="sf-icon-btn"
            onClick={() => navigate('/saved')}
            aria-label={t('sf.savedBooks')}
            title={t('sf.savedBooks')}
          >
            <Heart size={18} />
            {savedCount > 0 && <span className="sf-badge-dot">{savedCount}</span>}
          </button>

          {/* My Loans */}
          <button
            type="button"
            className="sf-icon-btn sf-hide-mobile"
            onClick={() => navigate('/my-loans')}
            aria-label={t('nav.loans')}
            title={t('nav.loans')}
          >
            <BookMarked size={18} />
            {loanCount > 0 && <span className="sf-badge-dot">{loanCount}</span>}
          </button>

          {/* Borrowing Cart */}
          <button
            type="button"
            className="sf-icon-btn"
            onClick={onCart}
            aria-label={t('nav.cart')}
            title={t('nav.cart')}
          >
            <ShoppingCart size={18} />
            {cartCount > 0 && <span className="sf-badge-dot">{cartCount}</span>}
          </button>

          {/* AI Librarian */}
          <button
            type="button"
            className="sf-icon-btn sf-hide-mobile"
            onClick={() => onAI()}
            aria-label={t('nav.assistant')}
            title={t('nav.assistant')}
          >
            <Sparkles size={18} />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            className="sf-icon-btn sf-hide-mobile"
            onClick={() => setDark(!dark)}
            aria-label={t('nav.toggleTheme')}
            title={t('nav.toggleTheme')}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            className="sf-icon-btn sf-hide-mobile"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            aria-label={t('nav.changeLanguage')}
            title={t('nav.changeLanguage')}
            style={{ fontWeight: 700, fontSize: '0.76rem', width: 'auto', paddingInline: 10 }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Globe size={15} />
              {lang === 'ar' ? 'EN' : 'ع'}
            </span>
          </button>

          {/* Account / Login */}
          {currentUser ? (
            <>
              {currentUser.role === 'admin' && (
                <button
                  type="button"
                  className="sf-btn sf-btn-sm sf-btn-white sf-hide-mobile"
                  onClick={() => navigate('/admin/storefront')}
                >
                  <Shield size={15} />
                  {t('nav.adminPanel')}
                </button>
              )}
              {currentUser.role === 'librarian' && (
                <button
                  type="button"
                  className="sf-btn sf-btn-sm sf-btn-white sf-hide-mobile"
                  onClick={() => navigate('/librarian')}
                >
                  <LayoutDashboard size={15} />
                  {t('nav.librarianPanel')}
                </button>
              )}
              <button
                type="button"
                className="sf-icon-btn sf-hide-mobile"
                onClick={onLogout}
                title={`${currentUser.name} · ${t('nav.signOut')}`}
                aria-label={t('nav.signOut')}
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="sf-btn sf-btn-sm sf-btn-dark sf-hide-mobile"
              onClick={() => navigate('/login')}
            >
              <LogIn size={15} />
              {t('nav.signIn')}
            </button>
          )}

          <button
            type="button"
            className="sf-icon-btn sf-mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="sf-container sf-search-bar-drop">
          <form className="sf-search-form" onSubmit={submitSearch}>
            <Search size={18} />
            <input
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('catalog.searchPlaceholder')}
              aria-label={t('common.search')}
            />
            <button type="submit" className="sf-btn sf-btn-sm sf-btn-blue">
              {t('common.search')}
            </button>
          </form>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="sf-mobile-drawer">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sf-btn ${isRouteActive(item.path) ? 'sf-btn-blue' : 'sf-btn-white'}`}
              style={{ justifyContent: 'flex-start' }}
              onClick={() => { openLink(item.path); setMobileOpen(false); }}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="sf-btn sf-btn-white"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { navigate('/saved'); setMobileOpen(false); }}
          >
            <Heart size={16} />
            {t('sf.savedBooks')} ({savedCount})
          </button>
          <button
            type="button"
            className="sf-btn sf-btn-white"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { navigate('/my-loans'); setMobileOpen(false); }}
          >
            <BookMarked size={16} />
            {t('nav.loans')} ({loanCount})
          </button>
          <button
            type="button"
            className="sf-btn sf-btn-white"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => { onAI(); setMobileOpen(false); }}
          >
            <Sparkles size={16} />
            {t('nav.assistant')}
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="sf-btn sf-btn-white"
              style={{ flex: 1 }}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
              {t('nav.toggleTheme')}
            </button>
            <button
              type="button"
              className="sf-btn sf-btn-white"
              style={{ flex: 1 }}
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            >
              <Globe size={16} />
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
          </div>
          {currentUser ? (
            <button
              type="button"
              className="sf-btn sf-btn-dark"
              onClick={() => { onLogout(); setMobileOpen(false); }}
            >
              <LogOut size={16} />
              {t('nav.signOut')}
            </button>
          ) : (
            <button
              type="button"
              className="sf-btn sf-btn-blue"
              onClick={() => { navigate('/login'); setMobileOpen(false); }}
            >
              <LogIn size={16} />
              {t('nav.signIn')}
            </button>
          )}
        </div>
      )}
    </header>
  );
}

/**
 * Section 11: Dynamic Split Dark Footer
 */
export function StorefrontFooter({ storefront, lang, t }) {
  const openLink = useSmartLink();
  const footer = storefront?.footer;

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null); // { ok: boolean, msg: string }
  const [bgFailed, setBgFailed] = useState(false);

  if (!footer) return null;

  const groups = footer.groups || [];
  const contact = footer.contact || {};
  const infoLinks = footer.infoLinks || [];
  const sub = footer.subscribe || {};
  const socials = contact.socials || {};

  const submitSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await api.storefront.subscribeNewsletter({
        email: email.trim(),
        source: 'footer',
        locale: lang
      });
      setEmail('');
      setStatus({
        ok: true,
        msg: res?.alreadySubscribed ? t('sf.alreadySubscribed') : t('sf.subscribedSuccess')
      });
    } catch (err) {
      setStatus({ ok: false, msg: err?.message || t('common.error') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="sf-footer-wrap">
      <div className="sf-container">
        <div className="sf-footer-box">
          {/* Left Dark Column */}
          <div className="sf-footer-left">
            {groups.length > 0 && (
              <div className="sf-footer-columns">
                {groups.map((grp) => (
                  <div key={grp.id} className="sf-footer-col">
                    <strong>{grp.title}</strong>
                    <ul>
                      {(grp.links || []).map((lnk) => (
                        <li key={lnk.id}>
                          <button type="button" onClick={() => openLink(lnk.url)}>
                            {lnk.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <div className="sf-footer-meta-grid">
              {contact.phone && (
                <div className="sf-footer-meta-block">
                  <small>{t('sf.supportService')}</small>
                  <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} dir="ltr">
                    {contact.phone}
                  </a>
                </div>
              )}

              {infoLinks.length > 0 && (
                <div className="sf-footer-meta-block">
                  <small>{t('sf.informationLabel')}</small>
                  <div className="sf-footer-info-links">
                    {infoLinks.map((inf, idx) => (
                      <button key={idx} type="button" onClick={() => openLink(inf.url)}>
                        {inf.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sf-footer-copy">
              <span>{footer.copyright}</span>
              <span style={{ display: 'inline-flex', gap: 12 }}>
                {socials.twitter && (
                  <a href={socials.twitter} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                    X
                  </a>
                )}
                {socials.instagram && (
                  <a href={socials.instagram} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                    Instagram
                  </a>
                )}
                {socials.linkedin && (
                  <a href={socials.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                    LinkedIn
                  </a>
                )}
              </span>
            </div>
          </div>

          {/* Right Dark Subscribe Panel */}
          <div className="sf-footer-subscribe">
            {sub.imageUrl && !bgFailed && (
              <img
                src={sub.imageUrl}
                alt={sub.imageAlt || ''}
                className="sf-footer-sub-bg"
                loading="lazy"
                onError={() => setBgFailed(true)}
              />
            )}
            <div className="sf-footer-sub-scrim" />

            <div className="sf-footer-sub-inner">
              {sub.headline && <h3>{sub.headline}</h3>}
              {sub.text && <p>{sub.text}</p>}

              <form className="sf-footer-sub-form" onSubmit={submitSubscribe}>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={sub.placeholder || 'email@example.com'}
                  aria-label={sub.placeholder || 'Email address'}
                />
                {sub.buttonLabel && (
                  <button type="submit" className="sf-btn sf-btn-blue" disabled={busy}>
                    {busy ? t('common.processing') : sub.buttonLabel}
                  </button>
                )}
              </form>

              {status && (
                <p
                  className={`sf-feedback-msg ${status.ok ? '' : 'sf-feedback-err'}`}
                  style={{ color: status.ok ? '#93c5fd' : '#fca5a5' }}
                  role="status"
                >
                  {status.msg}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
