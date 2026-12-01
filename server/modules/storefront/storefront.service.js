import { query, withTransaction } from '../../config/db.js';
import { recordAuditLog } from '../../middlewares/audit.js';
import {
  getCachedStorefront,
  setCachedStorefront,
  invalidateStorefrontCache
} from './storefront.cache.js';

function pick(lang, enVal, arVal) {
  if (lang === 'ar') {
    return arVal !== null && arVal !== undefined && String(arVal).trim() !== ''
      ? String(arVal)
      : String(enVal ?? '');
  }
  return enVal !== null && enVal !== undefined && String(enVal).trim() !== ''
    ? String(enVal)
    : String(arVal ?? '');
}

function safeJsonParse(raw, fallback = null) {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function makeSlug(input, prefix = 'item') {
  const base = String(input || '')
    .toLowerCase()
    .trim()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `${prefix}-${Date.now().toString(36)}`;
}

/**
 * Compute live counts directly from MySQL for counters linked to live data.
 */
export async function computeLiveCounts() {
  const [
    booksRows,
    copiesTotalRows,
    copiesAvailRows,
    membersRows,
    loansRows,
    catsRows
  ] = await Promise.all([
    query("SELECT COUNT(id) AS cnt FROM books WHERE status = 'active' AND is_visible = 1"),
    query(`SELECT COUNT(bc.id) AS cnt
           FROM book_copies bc
           JOIN books b ON bc.book_id = b.id
           WHERE b.status = 'active' AND b.is_visible = 1`),
    query(`SELECT COUNT(bc.id) AS cnt
           FROM book_copies bc
           JOIN books b ON bc.book_id = b.id
           WHERE b.status = 'active' AND b.is_visible = 1 AND bc.status = 'available'`),
    query("SELECT COUNT(id) AS cnt FROM users WHERE role = 'member' AND status = 'active'"),
    query('SELECT COUNT(id) AS cnt FROM loans'),
    query('SELECT COUNT(id) AS cnt FROM categories WHERE is_visible = 1')
  ]);

  return {
    books_total: Number(booksRows[0]?.cnt || 0),
    copies_total: Number(copiesTotalRows[0]?.cnt || 0),
    copies_available: Number(copiesAvailRows[0]?.cnt || 0),
    members_active: Number(membersRows[0]?.cnt || 0),
    loans_total: Number(loansRows[0]?.cnt || 0),
    categories_total: Number(catsRows[0]?.cnt || 0)
  };
}

function formatCounterRow(row, lang, liveCounts) {
  const isLive = row.live_source && row.live_source !== 'none' && liveCounts[row.live_source] !== undefined;
  const rawVal = isLive ? liveCounts[row.live_source] : Number(row.manual_value || 0);
  const value = Number.isInteger(rawVal) ? rawVal : Number(rawVal.toFixed(1));
  return {
    id: row.id,
    placement: row.placement,
    value,
    prefix: row.prefix || '',
    suffix: row.suffix || '',
    label: pick(lang, row.label_en, row.label_ar),
    liveSource: row.live_source || 'none',
    sortOrder: row.sort_order
  };
}

/**
 * Fetch storefront-ready books with localized fields, availability badge state,
 * and hidden-category filtering.
 */
async function fetchNewArrivalsBooks({ mode, limit = 8, bookIds = [], lang = 'en' }) {
  const baseSql = `
    SELECT
      b.id, b.isbn, b.title, b.title_en, b.publication_year,
      b.language, b.language_en, b.description, b.description_en,
      b.cover_url, b.rating, COALESCE(b.ratings_count, 0) AS ratings_count,
      b.status, b.is_visible,
      GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS author_ar,
      GROUP_CONCAT(DISTINCT COALESCE(NULLIF(a.name_en, ''), a.name) SEPARATOR ', ') AS author_en,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT CASE WHEN c.is_visible = 1 THEN c.name END ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_ar,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT CASE WHEN c.is_visible = 1 THEN COALESCE(NULLIF(c.name_en, ''), c.name) END ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_en,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT CASE WHEN c.is_visible = 1 THEN c.slug END ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_slug,
      COALESCE(copies_agg.total_copies, 0) AS total_copies,
      COALESCE(copies_agg.available_copies, 0) AS available_copies,
      COALESCE(copies_agg.reserved_copies, 0) AS reserved_copies,
      COALESCE(copies_agg.shelf_location, '') AS shelf_ar,
      COALESCE(copies_agg.shelf_location_en, '') AS shelf_en
    FROM books b
    LEFT JOIN book_authors ba ON b.id = ba.book_id
    LEFT JOIN authors a ON ba.author_id = a.id
    LEFT JOIN book_categories bc ON b.id = bc.book_id
    LEFT JOIN categories c ON bc.category_id = c.id
    LEFT JOIN (
      SELECT
        book_id,
        COUNT(id) AS total_copies,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available_copies,
        SUM(CASE WHEN status = 'reserved' THEN 1 ELSE 0 END) AS reserved_copies,
        MIN(shelf_location) AS shelf_location,
        MIN(shelf_location_en) AS shelf_location_en
      FROM book_copies
      GROUP BY book_id
    ) copies_agg ON b.id = copies_agg.book_id
    WHERE b.status = 'active'
      AND b.is_visible = 1
      AND (
        NOT EXISTS (SELECT 1 FROM book_categories bcx WHERE bcx.book_id = b.id)
        OR EXISTS (
          SELECT 1 FROM book_categories bcy
          JOIN categories cy ON bcy.category_id = cy.id
          WHERE bcy.book_id = b.id AND cy.is_visible = 1
        )
      )
  `;

  let rows = [];
  const cleanIds = Array.isArray(bookIds)
    ? bookIds.map((n) => parseInt(n, 10)).filter((n) => Number.isInteger(n) && n > 0)
    : [];

  if (mode === 'manual' && cleanIds.length > 0) {
    const placeholders = cleanIds.map(() => '?').join(',');
    const manualRows = await query(
      `${baseSql} AND b.id IN (${placeholders}) GROUP BY b.id`,
      cleanIds
    );
    const byId = new Map(manualRows.map((r) => [Number(r.id), r]));
    rows = cleanIds.map((id) => byId.get(id)).filter(Boolean);
  } else {
    const safeLimit = Math.min(24, Math.max(1, parseInt(limit, 10) || 8));
    rows = await query(
      `${baseSql} GROUP BY b.id ORDER BY b.created_at DESC, b.id ASC LIMIT ?`,
      [safeLimit]
    );
  }

  return rows.map((r) => {
    const available = Number(r.available_copies || 0);
    const reserved = Number(r.reserved_copies || 0);
    const total = Number(r.total_copies || 0);
    const availabilityStatus = available > 0 ? 'available' : reserved > 0 ? 'reserved' : 'borrowed';

    return {
      id: r.id,
      isbn: r.isbn,
      title: pick(lang, r.title_en, r.title),
      titleAr: r.title,
      titleEn: r.title_en || r.title,
      author: pick(lang, r.author_en, r.author_ar),
      authorAr: r.author_ar || '',
      authorEn: r.author_en || r.author_ar || '',
      category: pick(lang, r.category_en, r.category_ar),
      categoryAr: r.category_ar || '',
      categoryEn: r.category_en || r.category_ar || '',
      categorySlug: r.category_slug || '',
      description: pick(lang, r.description_en, r.description),
      descriptionAr: r.description || '',
      descriptionEn: r.description_en || r.description || '',
      language: pick(lang, r.language_en, r.language),
      languageAr: r.language || '',
      languageEn: r.language_en || r.language || '',
      shelf: pick(lang, r.shelf_en, r.shelf_ar),
      shelfAr: r.shelf_ar || '',
      shelfEn: r.shelf_en || r.shelf_ar || '',
      year: r.publication_year ? String(r.publication_year) : '',
      cover: r.cover_url || '',
      rating: Number(r.rating || 0),
      reviewsCount: Number(r.ratings_count || 0),
      available,
      reserved,
      total,
      availabilityStatus
    };
  });
}

/**
 * Public aggregated Storefront Homepage payload (cached per language).
 */
export async function getHomePayload(rawLang = 'en') {
  const lang = rawLang === 'ar' ? 'ar' : 'en';
  const cacheKey = `home:${lang}`;
  const cached = getCachedStorefront(cacheKey);
  if (cached) return cached;

  const [
    settingsRows,
    sectionRows,
    heroRows,
    navRows,
    categoryRows,
    mediaRows,
    counterRows,
    liveCounts,
    tabRows,
    faqRows,
    reviewRows,
    newsRows,
    footerGroupRows,
    footerLinkRows
  ] = await Promise.all([
    query('SELECT setting_key, value_en, value_ar, value_json FROM site_settings'),
    query('SELECT section_key, label_en, label_ar, enabled, sort_order FROM homepage_sections ORDER BY sort_order ASC'),
    query('SELECT * FROM hero_content WHERE id = 1 LIMIT 1'),
    query('SELECT id, label_en, label_ar, path, sort_order FROM nav_items WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
    query(`
      SELECT c.id, c.name, c.name_en, c.slug, c.description, c.description_en,
             c.icon, c.image_url, c.sort_order,
             COUNT(DISTINCT CASE WHEN b.status = 'active' AND b.is_visible = 1 THEN b.id END) AS book_count
      FROM categories c
      LEFT JOIN book_categories bc ON c.id = bc.category_id
      LEFT JOIN books b ON bc.book_id = b.id
      WHERE c.is_visible = 1
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `),
    query("SELECT * FROM media_assets WHERE slot_group = 'showcase' AND is_visible = 1 ORDER BY sort_order ASC, id ASC"),
    query('SELECT * FROM counters WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
    computeLiveCounts(),
    query('SELECT * FROM reimagined_tabs WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM faqs WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
    query("SELECT * FROM reviews WHERE status = 'approved' ORDER BY is_featured DESC, sort_order ASC, id DESC LIMIT 9"),
    query('SELECT * FROM news_posts WHERE is_visible = 1 ORDER BY sort_order ASC, published_at DESC, id DESC LIMIT 6'),
    query('SELECT * FROM footer_groups WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM footer_links WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC')
  ]);

  const sMap = {};
  const sJson = {};
  for (const r of settingsRows) {
    sMap[r.setting_key] = pick(lang, r.value_en, r.value_ar);
    if (r.value_json !== null && r.value_json !== undefined) {
      sJson[r.setting_key] = safeJsonParse(r.value_json, null);
    }
  }
  // Exact raw URLs (do not fallback if admin intentionally cleared an image URL)
  const rawUrlSetting = (key) => {
    const found = settingsRows.find((x) => x.setting_key === key);
    if (!found) return '';
    return String(found.value_en ?? found.value_ar ?? '').trim();
  };

  const arrivalsConfig = sJson.new_arrivals_mode || { limit: 8, bookIds: [] };
  const arrivalsMode = (settingsRows.find((x) => x.setting_key === 'new_arrivals_mode')?.value_en || 'latest').trim();
  const newArrivalsBooks = await fetchNewArrivalsBooks({
    mode: arrivalsMode,
    limit: arrivalsConfig?.limit || 8,
    bookIds: arrivalsConfig?.bookIds || [],
    lang
  });

  const heroRow = heroRows[0] || {};
  const formattedCounters = counterRows.map((c) => formatCounterRow(c, lang, liveCounts));
  const heroCounters = formattedCounters.filter((c) => c.placement === 'hero');
  const reimaginedCounters = formattedCounters.filter((c) => c.placement === 'reimagined');

  const mappedMedia = mediaRows.map((m) => ({
    id: m.id,
    slotPosition: m.slot_position,
    title: pick(lang, m.title_en, m.title_ar),
    alt: pick(lang, m.alt_en, m.alt_ar),
    imageUrl: m.image_url,
    linkUrl: m.link_url || ''
  }));

  const leftSlider = mappedMedia.filter((m) => m.slotPosition === 'left_slider');
  const rightTop = mappedMedia.find((m) => m.slotPosition === 'right_top') || null;
  const rightBottom = mappedMedia.find((m) => m.slotPosition === 'right_bottom') || null;

  const linksByGroup = new Map();
  for (const link of footerLinkRows) {
    if (!linksByGroup.has(link.group_id)) linksByGroup.set(link.group_id, []);
    linksByGroup.get(link.group_id).push({
      id: link.id,
      label: pick(lang, link.label_en, link.label_ar),
      url: link.url
    });
  }

  const payload = {
    lang,
    brand: {
      name: sMap.brand_name || '',
      tagline: sMap.brand_tagline || '',
      siteTitle: sMap.site_title || sMap.brand_name || '',
      siteDescription: sMap.site_description || '',
      logoUrl: rawUrlSetting('logo_url'),
      logoAlt: sMap.logo_alt || sMap.brand_name || '',
      faviconUrl: rawUrlSetting('favicon_url') || '/favicon.svg'
    },
    navItems: navRows.map((n) => ({
      id: n.id,
      label: pick(lang, n.label_en, n.label_ar),
      path: n.path
    })),
    sections: sectionRows.map((s) => ({
      key: s.section_key,
      label: pick(lang, s.label_en, s.label_ar),
      enabled: Boolean(s.enabled),
      sortOrder: s.sort_order
    })),
    hero: {
      badge: pick(lang, heroRow.badge_en, heroRow.badge_ar),
      headline: pick(lang, heroRow.headline_en, heroRow.headline_ar),
      subheadline: pick(lang, heroRow.subheadline_en, heroRow.subheadline_ar),
      primaryCtaLabel: pick(lang, heroRow.primary_cta_label_en, heroRow.primary_cta_label_ar),
      primaryCtaLink: heroRow.primary_cta_link || '/catalog',
      secondaryCtaLabel: pick(lang, heroRow.secondary_cta_label_en, heroRow.secondary_cta_label_ar),
      secondaryCtaLink: heroRow.secondary_cta_link || '/login',
      emailPlaceholder: pick(lang, heroRow.email_placeholder_en, heroRow.email_placeholder_ar),
      helperText: pick(lang, heroRow.helper_text_en, heroRow.helper_text_ar),
      imageUrl: heroRow.hero_image_url || '',
      imageAlt: pick(lang, heroRow.hero_image_alt_en, heroRow.hero_image_alt_ar),
      counters: heroCounters
    },
    categories: categoryRows.map((c) => ({
      id: c.id,
      slug: c.slug || String(c.id),
      name: pick(lang, c.name_en, c.name),
      nameAr: c.name,
      nameEn: c.name_en || c.name,
      description: pick(lang, c.description_en, c.description),
      icon: c.icon || 'BookOpen',
      imageUrl: c.image_url || '',
      bookCount: Number(c.book_count || 0)
    })),
    showcase: {
      leftSlider,
      rightTop,
      rightBottom,
      items: mappedMedia
    },
    newArrivals: {
      heading: sMap.new_arrivals_heading || '',
      sub: sMap.new_arrivals_sub || '',
      mode: arrivalsMode,
      books: newArrivalsBooks
    },
    promoBanner: {
      headline: sMap.promo_headline || '',
      subtext: sMap.promo_subtext || '',
      ctaLabel: sMap.promo_cta_label || '',
      ctaLink: rawUrlSetting('promo_cta_link') || '/catalog',
      imageUrl: rawUrlSetting('promo_image_url'),
      imageAlt: sMap.promo_image_alt || ''
    },
    reimagined: {
      heading: sMap.reimagined_heading || '',
      intro: sMap.reimagined_intro || '',
      imageUrl: rawUrlSetting('reimagined_image_url'),
      imageAlt: sMap.reimagined_image_alt || '',
      tabs: tabRows.map((t) => ({
        id: t.id,
        icon: t.icon || 'BookOpen',
        title: pick(lang, t.title_en, t.title_ar),
        subtitle: pick(lang, t.subtitle_en, t.subtitle_ar),
        imageUrl: t.image_url || '',
        imageAlt: pick(lang, t.image_alt_en, t.image_alt_ar)
      })),
      counters: reimaginedCounters
    },
    faq: {
      heading: sMap.faq_heading || '',
      ctaLabel: sMap.faq_cta_label || '',
      ctaLink: rawUrlSetting('faq_cta_link') || '/contact',
      items: faqRows.map((f) => ({
        id: f.id,
        question: pick(lang, f.question_en, f.question_ar),
        answer: pick(lang, f.answer_en, f.answer_ar)
      }))
    },
    reviews: {
      heading: sMap.reviews_heading || '',
      intro: sMap.reviews_intro || '',
      items: reviewRows.map((r) => ({
        id: r.id,
        memberName: pick(lang, r.member_name_en, r.member_name_ar),
        memberRole: pick(lang, r.member_role_en, r.member_role_ar),
        avatarUrl: r.avatar_url || '',
        rating: Number(r.rating || 5),
        quote: pick(lang, r.quote_en, r.quote_ar),
        isFeatured: Boolean(r.is_featured),
        createdAt: r.created_at
      }))
    },
    news: {
      heading: sMap.news_heading || '',
      sub: sMap.news_sub || '',
      items: newsRows.map((n) => ({
        id: n.id,
        slug: n.slug,
        title: pick(lang, n.title_en, n.title_ar),
        excerpt: pick(lang, n.excerpt_en, n.excerpt_ar),
        body: pick(lang, n.body_en, n.body_ar),
        imageUrl: n.image_url || '',
        imageAlt: pick(lang, n.image_alt_en, n.image_alt_ar),
        linkUrl: n.link_url || `/news?post=${n.slug}`,
        publishedAt: n.published_at
      }))
    },
    about: {
      headline: sMap.about_headline || '',
      body: sMap.about_body || ''
    },
    legal: {
      termsLabel: sMap.info_terms_label || '',
      termsUrl: rawUrlSetting('info_terms_url') || '/terms',
      termsContent: sMap.terms_content || '',
      privacyLabel: sMap.info_privacy_label || '',
      privacyUrl: rawUrlSetting('info_privacy_url') || '/privacy',
      privacyContent: sMap.privacy_content || ''
    },
    footer: {
      groups: footerGroupRows.map((g) => ({
        id: g.id,
        title: pick(lang, g.title_en, g.title_ar),
        links: linksByGroup.get(g.id) || []
      })),
      contact: {
        phone: sMap.contact_phone || '',
        email: sMap.contact_email || '',
        address: sMap.contact_address || '',
        hours: sMap.contact_hours || '',
        socials: sJson.social_links || {}
      },
      infoLinks: [
        ...(sMap.info_terms_label ? [{ label: sMap.info_terms_label, url: rawUrlSetting('info_terms_url') || '/terms' }] : []),
        ...(sMap.info_privacy_label ? [{ label: sMap.info_privacy_label, url: rawUrlSetting('info_privacy_url') || '/privacy' }] : [])
      ],
      copyright: sMap.copyright_text || '',
      subscribe: {
        headline: sMap.footer_sub_headline || '',
        text: sMap.footer_sub_text || '',
        placeholder: sMap.footer_sub_placeholder || '',
        buttonLabel: sMap.footer_sub_button || '',
        imageUrl: rawUrlSetting('footer_sub_image_url'),
        imageAlt: sMap.footer_sub_image_alt || ''
      }
    }
  };

  setCachedStorefront(cacheKey, payload);
  return payload;
}

/**
 * Public full news list for /news page.
 */
export async function listPublicNews(rawLang = 'en') {
  const lang = rawLang === 'ar' ? 'ar' : 'en';
  const rows = await query(
    'SELECT * FROM news_posts WHERE is_visible = 1 ORDER BY sort_order ASC, published_at DESC, id DESC'
  );
  return rows.map((n) => ({
    id: n.id,
    slug: n.slug,
    title: pick(lang, n.title_en, n.title_ar),
    excerpt: pick(lang, n.excerpt_en, n.excerpt_ar),
    body: pick(lang, n.body_en, n.body_ar),
    imageUrl: n.image_url || '',
    imageAlt: pick(lang, n.image_alt_en, n.image_alt_ar),
    linkUrl: n.link_url || `/news?post=${n.slug}`,
    publishedAt: n.published_at
  }));
}

/**
 * Newsletter subscription (Hero & Footer forms).
 */
export async function subscribeNewsletter({ email, source = 'hero', locale = 'en' }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(cleanEmail)) {
    const err = new Error('Please enter a valid email address');
    err.status = 400;
    err.code = 'INVALID_EMAIL';
    throw err;
  }

  const existing = await query('SELECT id FROM newsletter_subscribers WHERE email = ?', [cleanEmail]);
  if (existing.length > 0) {
    return { subscribed: true, alreadySubscribed: true, email: cleanEmail };
  }

  await query(
    'INSERT INTO newsletter_subscribers (email, source, locale) VALUES (?, ?, ?)',
    [cleanEmail, String(source || 'hero').slice(0, 40), locale === 'ar' ? 'ar' : 'en']
  );

  return { subscribed: true, alreadySubscribed: false, email: cleanEmail };
}

/**
 * Public / Member review submission -> arrives as 'pending' for admin moderation.
 */
export async function submitMemberReview({ userId = null, memberName, memberRole = '', rating = 5, quote }) {
  const cleanName = String(memberName || '').trim();
  const cleanQuote = String(quote || '').trim();
  const ratingInt = parseInt(rating, 10);

  if (!cleanName || cleanName.length < 2) {
    const err = new Error('Name is required');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }
  if (!cleanQuote || cleanQuote.length < 10) {
    const err = new Error('Review text must be at least 10 characters');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }
  if (!Number.isInteger(ratingInt) || ratingInt < 1 || ratingInt > 5) {
    const err = new Error('Rating must be between 1 and 5');
    err.status = 400;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const result = await query(
    `INSERT INTO reviews (
      user_id, member_name_en, member_name_ar, member_role_en, member_role_ar,
      rating, quote_en, quote_ar, status, is_featured, sort_order
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, 99)`,
    [userId, cleanName, cleanName, memberRole.trim(), memberRole.trim(), ratingInt, cleanQuote, cleanQuote]
  );

  return { id: result.insertId, status: 'pending' };
}

/* ============================================================================
   ADMIN STOREFRONT MANAGEMENT (Full Bilingual CRUD + Cache Invalidation)
   ============================================================================ */

export async function getAdminStorefrontBundle() {
  const [
    settingsRows,
    sections,
    heroRows,
    navItems,
    mediaAssets,
    counters,
    liveCounts,
    categories,
    reimaginedTabs,
    faqs,
    reviews,
    bookRatings,
    newsPosts,
    footerGroups,
    footerLinks,
    subscribers,
    books
  ] = await Promise.all([
    query('SELECT setting_key, value_en, value_ar, value_json, updated_at FROM site_settings'),
    query('SELECT * FROM homepage_sections ORDER BY sort_order ASC'),
    query('SELECT * FROM hero_content WHERE id = 1 LIMIT 1'),
    query('SELECT * FROM nav_items ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM media_assets ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM counters ORDER BY placement ASC, sort_order ASC, id ASC'),
    computeLiveCounts(),
    query(`
      SELECT c.*,
             COUNT(DISTINCT bc.book_id) AS book_count
      FROM categories c
      LEFT JOIN book_categories bc ON c.id = bc.category_id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `),
    query('SELECT * FROM reimagined_tabs ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM reviews ORDER BY is_featured DESC, sort_order ASC, id DESC'),
    query(`
      SELECT br.id, br.book_id, br.user_id, br.rating, br.review, br.status, br.created_at, br.updated_at,
             b.title AS book_title_ar, COALESCE(b.title_en, b.title) AS book_title_en,
             u.full_name AS user_name, u.email AS user_email
      FROM book_ratings br
      JOIN books b ON br.book_id = b.id
      JOIN users u ON br.user_id = u.id
      ORDER BY br.updated_at DESC
    `),
    query('SELECT * FROM news_posts ORDER BY sort_order ASC, id DESC'),
    query('SELECT * FROM footer_groups ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM footer_links ORDER BY group_id ASC, sort_order ASC, id ASC'),
    query('SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC LIMIT 200'),
    query(`
      SELECT b.id, b.isbn, b.title, b.title_en, b.publication_year, b.cover_url, b.status, b.is_visible,
             GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS author_ar,
             GROUP_CONCAT(DISTINCT COALESCE(NULLIF(a.name_en, ''), a.name) SEPARATOR ', ') AS author_en,
             GROUP_CONCAT(DISTINCT bc.category_id SEPARATOR ',') AS category_ids
      FROM books b
      LEFT JOIN book_authors ba ON b.id = ba.book_id
      LEFT JOIN authors a ON ba.author_id = a.id
      LEFT JOIN book_categories bc ON b.id = bc.book_id
      GROUP BY b.id
      ORDER BY b.id ASC
    `)
  ]);

  const settings = {};
  for (const r of settingsRows) {
    settings[r.setting_key] = {
      en: r.value_en ?? '',
      ar: r.value_ar ?? '',
      json: safeJsonParse(r.value_json, null)
    };
  }

  return {
    settings,
    sections: sections.map((s) => ({ ...s, enabled: Boolean(s.enabled) })),
    hero: heroRows[0] || {},
    navItems: navItems.map((n) => ({ ...n, is_visible: Boolean(n.is_visible) })),
    mediaAssets: mediaAssets.map((m) => ({ ...m, is_visible: Boolean(m.is_visible) })),
    counters: counters.map((c) => ({ ...c, is_visible: Boolean(c.is_visible), manual_value: Number(c.manual_value) })),
    liveCounts,
    categories: categories.map((c) => ({ ...c, is_visible: Boolean(c.is_visible), book_count: Number(c.book_count || 0) })),
    reimaginedTabs: reimaginedTabs.map((t) => ({ ...t, is_visible: Boolean(t.is_visible) })),
    faqs: faqs.map((f) => ({ ...f, is_visible: Boolean(f.is_visible) })),
    reviews: reviews.map((r) => ({ ...r, is_featured: Boolean(r.is_featured), rating: Number(r.rating) })),
    bookRatings: bookRatings.map((r) => ({ ...r, rating: Number(r.rating) })),
    newsPosts: newsPosts.map((n) => ({ ...n, is_visible: Boolean(n.is_visible) })),
    footerGroups: footerGroups.map((g) => ({
      ...g,
      is_visible: Boolean(g.is_visible),
      links: footerLinks
        .filter((l) => l.group_id === g.id)
        .map((l) => ({ ...l, is_visible: Boolean(l.is_visible) }))
    })),
    subscribers,
    books: books.map((b) => ({
      ...b,
      is_visible: Boolean(b.is_visible),
      category_ids: b.category_ids
        ? String(b.category_ids).split(',').map((id) => parseInt(id, 10)).filter(Boolean)
        : []
    }))
  };
}

export async function updateSiteSettings(settingsPayload, actorUserId) {
  await withTransaction(async (conn) => {
    for (const [key, val] of Object.entries(settingsPayload || {})) {
      if (!key || typeof val !== 'object') continue;
      const enVal = val.en !== undefined ? String(val.en) : null;
      const arVal = val.ar !== undefined ? String(val.ar) : null;
      const jsonVal = val.json !== undefined && val.json !== null ? JSON.stringify(val.json) : null;
      await conn.query(
        `INSERT INTO site_settings (setting_key, value_en, value_ar, value_json)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           value_en = COALESCE(VALUES(value_en), value_en),
           value_ar = COALESCE(VALUES(value_ar), value_ar),
           value_json = COALESCE(VALUES(value_json), value_json)`,
        [key, enVal, arVal, jsonVal]
      );
    }
  });

  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update storefront settings', 'StorefrontSettings', 'SITE_SETTINGS', {
    keys: Object.keys(settingsPayload || {})
  });
  return { updated: true };
}

export async function updateHomepageSections(sectionsList, actorUserId) {
  if (!Array.isArray(sectionsList)) return { updated: false };
  await withTransaction(async (conn) => {
    for (let i = 0; i < sectionsList.length; i++) {
      const s = sectionsList[i];
      if (!s?.section_key) continue;
      await conn.query(
        'UPDATE homepage_sections SET enabled = ?, sort_order = ? WHERE section_key = ?',
        [s.enabled ? 1 : 0, s.sort_order ?? i + 1, s.section_key]
      );
    }
  });
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update homepage sections order/visibility', 'HomepageSections', 'ALL');
  return { updated: true };
}

export async function updateHeroContent(data, actorUserId) {
  await query(
    `INSERT INTO hero_content (
      id, badge_en, badge_ar, headline_en, headline_ar, subheadline_en, subheadline_ar,
      primary_cta_label_en, primary_cta_label_ar, primary_cta_link,
      secondary_cta_label_en, secondary_cta_label_ar, secondary_cta_link,
      email_placeholder_en, email_placeholder_ar, helper_text_en, helper_text_ar,
      hero_image_url, hero_image_alt_en, hero_image_alt_ar
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      badge_en = VALUES(badge_en),
      badge_ar = VALUES(badge_ar),
      headline_en = VALUES(headline_en),
      headline_ar = VALUES(headline_ar),
      subheadline_en = VALUES(subheadline_en),
      subheadline_ar = VALUES(subheadline_ar),
      primary_cta_label_en = VALUES(primary_cta_label_en),
      primary_cta_label_ar = VALUES(primary_cta_label_ar),
      primary_cta_link = VALUES(primary_cta_link),
      secondary_cta_label_en = VALUES(secondary_cta_label_en),
      secondary_cta_label_ar = VALUES(secondary_cta_label_ar),
      secondary_cta_link = VALUES(secondary_cta_link),
      email_placeholder_en = VALUES(email_placeholder_en),
      email_placeholder_ar = VALUES(email_placeholder_ar),
      helper_text_en = VALUES(helper_text_en),
      helper_text_ar = VALUES(helper_text_ar),
      hero_image_url = VALUES(hero_image_url),
      hero_image_alt_en = VALUES(hero_image_alt_en),
      hero_image_alt_ar = VALUES(hero_image_alt_ar)`,
    [
      data.badge_en ?? '',
      data.badge_ar ?? '',
      data.headline_en ?? '',
      data.headline_ar ?? '',
      data.subheadline_en ?? '',
      data.subheadline_ar ?? '',
      data.primary_cta_label_en ?? '',
      data.primary_cta_label_ar ?? '',
      data.primary_cta_link ?? '/catalog',
      data.secondary_cta_label_en ?? '',
      data.secondary_cta_label_ar ?? '',
      data.secondary_cta_link ?? '/login',
      data.email_placeholder_en ?? '',
      data.email_placeholder_ar ?? '',
      data.helper_text_en ?? '',
      data.helper_text_ar ?? '',
      data.hero_image_url ?? '',
      data.hero_image_alt_en ?? '',
      data.hero_image_alt_ar ?? ''
    ]
  );

  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update hero section', 'HeroContent', '1');
  const [updated] = await query('SELECT * FROM hero_content WHERE id = 1');
  return updated;
}

/* ── Generic sort-order batch helper ── */
const REORDER_TABLES = new Set([
  'nav_items',
  'media_assets',
  'counters',
  'categories',
  'reimagined_tabs',
  'faqs',
  'reviews',
  'news_posts',
  'footer_groups',
  'footer_links'
]);

export async function reorderRecords(tableName, orderedIds, actorUserId) {
  if (!REORDER_TABLES.has(tableName) || !Array.isArray(orderedIds)) {
    const err = new Error('Invalid reorder target');
    err.status = 400;
    throw err;
  }
  await withTransaction(async (conn) => {
    for (let i = 0; i < orderedIds.length; i++) {
      await conn.query(`UPDATE ${tableName} SET sort_order = ? WHERE id = ?`, [i + 1, orderedIds[i]]);
    }
  });
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, `Reorder ${tableName}`, tableName, 'BATCH', { orderedIds });
  return { reordered: true };
}

/* ── Navbar Items ── */
export async function createNavItem(data, actorUserId) {
  const res = await query(
    'INSERT INTO nav_items (label_en, label_ar, path, sort_order, is_visible) VALUES (?, ?, ?, ?, ?)',
    [data.label_en || '', data.label_ar || '', data.path || '/', data.sort_order ?? 10, data.is_visible === false ? 0 : 1]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Add navbar item', 'NavItem', res.insertId, data);
  return { id: res.insertId, ...data };
}

export async function updateNavItem(id, data, actorUserId) {
  await query(
    `UPDATE nav_items
     SET label_en = ?, label_ar = ?, path = ?, sort_order = COALESCE(?, sort_order), is_visible = ?
     WHERE id = ?`,
    [data.label_en ?? '', data.label_ar ?? '', data.path ?? '/', data.sort_order ?? null, data.is_visible ? 1 : 0, id]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update navbar item', 'NavItem', id, data);
  return { id: Number(id), ...data };
}

export async function deleteNavItem(id, actorUserId) {
  await query('DELETE FROM nav_items WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete navbar item', 'NavItem', id);
  return { deleted: true };
}

/* ── Media Assets (Showcase Mosaic) ── */
export async function createMediaAsset(data, actorUserId) {
  const res = await query(
    `INSERT INTO media_assets (
      slot_group, slot_position, title_en, title_ar, alt_en, alt_ar,
      image_url, link_url, sort_order, is_visible
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.slot_group || 'showcase',
      data.slot_position || 'left_slider',
      data.title_en || '',
      data.title_ar || '',
      data.alt_en || '',
      data.alt_ar || '',
      data.image_url || '',
      data.link_url || '',
      data.sort_order ?? 10,
      data.is_visible === false ? 0 : 1
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Add showcase media asset', 'MediaAsset', res.insertId);
  return { id: res.insertId, ...data };
}

export async function updateMediaAsset(id, data, actorUserId) {
  await query(
    `UPDATE media_assets
     SET slot_group = COALESCE(?, slot_group),
         slot_position = COALESCE(?, slot_position),
         title_en = ?, title_ar = ?, alt_en = ?, alt_ar = ?,
         image_url = ?, link_url = ?,
         sort_order = COALESCE(?, sort_order),
         is_visible = ?
     WHERE id = ?`,
    [
      data.slot_group || null,
      data.slot_position || null,
      data.title_en ?? '',
      data.title_ar ?? '',
      data.alt_en ?? '',
      data.alt_ar ?? '',
      data.image_url ?? '',
      data.link_url ?? '',
      data.sort_order ?? null,
      data.is_visible === false ? 0 : 1,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update showcase media asset', 'MediaAsset', id);
  return { id: Number(id), ...data };
}

export async function deleteMediaAsset(id, actorUserId) {
  await query('DELETE FROM media_assets WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete showcase media asset', 'MediaAsset', id);
  return { deleted: true };
}

/* ── Counters / Statistics ── */
export async function createCounter(data, actorUserId) {
  const res = await query(
    `INSERT INTO counters (placement, label_en, label_ar, manual_value, prefix, suffix, live_source, sort_order, is_visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.placement === 'hero' ? 'hero' : 'reimagined',
      data.label_en || '',
      data.label_ar || '',
      Number(data.manual_value || 0),
      data.prefix || '',
      data.suffix ?? '+',
      data.live_source || 'none',
      data.sort_order ?? 10,
      data.is_visible === false ? 0 : 1
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create counter', 'Counter', res.insertId);
  return { id: res.insertId, ...data };
}

export async function updateCounter(id, data, actorUserId) {
  await query(
    `UPDATE counters
     SET placement = ?, label_en = ?, label_ar = ?, manual_value = ?,
         prefix = ?, suffix = ?, live_source = ?,
         sort_order = COALESCE(?, sort_order), is_visible = ?
     WHERE id = ?`,
    [
      data.placement === 'hero' ? 'hero' : 'reimagined',
      data.label_en ?? '',
      data.label_ar ?? '',
      Number(data.manual_value || 0),
      data.prefix ?? '',
      data.suffix ?? '',
      data.live_source || 'none',
      data.sort_order ?? null,
      data.is_visible === false ? 0 : 1,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update counter', 'Counter', id);
  return { id: Number(id), ...data };
}

export async function deleteCounter(id, actorUserId) {
  await query('DELETE FROM counters WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete counter', 'Counter', id);
  return { deleted: true };
}

/* ── Reimagined Tabs ── */
export async function createReimaginedTab(data, actorUserId) {
  const res = await query(
    `INSERT INTO reimagined_tabs (icon, title_en, title_ar, subtitle_en, subtitle_ar, image_url, image_alt_en, image_alt_ar, sort_order, is_visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.icon || 'BookOpen',
      data.title_en || '',
      data.title_ar || '',
      data.subtitle_en || '',
      data.subtitle_ar || '',
      data.image_url || '',
      data.image_alt_en || '',
      data.image_alt_ar || '',
      data.sort_order ?? 10,
      data.is_visible === false ? 0 : 1
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create feature tab', 'ReimaginedTab', res.insertId);
  return { id: res.insertId, ...data };
}

export async function updateReimaginedTab(id, data, actorUserId) {
  await query(
    `UPDATE reimagined_tabs
     SET icon = ?, title_en = ?, title_ar = ?, subtitle_en = ?, subtitle_ar = ?,
         image_url = ?, image_alt_en = ?, image_alt_ar = ?,
         sort_order = COALESCE(?, sort_order), is_visible = ?
     WHERE id = ?`,
    [
      data.icon || 'BookOpen',
      data.title_en ?? '',
      data.title_ar ?? '',
      data.subtitle_en ?? '',
      data.subtitle_ar ?? '',
      data.image_url ?? '',
      data.image_alt_en ?? '',
      data.image_alt_ar ?? '',
      data.sort_order ?? null,
      data.is_visible === false ? 0 : 1,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update feature tab', 'ReimaginedTab', id);
  return { id: Number(id), ...data };
}

export async function deleteReimaginedTab(id, actorUserId) {
  await query('DELETE FROM reimagined_tabs WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete feature tab', 'ReimaginedTab', id);
  return { deleted: true };
}

/* ── FAQs ── */
export async function createFaq(data, actorUserId) {
  const res = await query(
    'INSERT INTO faqs (question_en, question_ar, answer_en, answer_ar, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?)',
    [data.question_en || '', data.question_ar || '', data.answer_en || '', data.answer_ar || '', data.sort_order ?? 10, data.is_visible === false ? 0 : 1]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create FAQ', 'FAQ', res.insertId);
  return { id: res.insertId, ...data };
}

export async function updateFaq(id, data, actorUserId) {
  await query(
    `UPDATE faqs
     SET question_en = ?, question_ar = ?, answer_en = ?, answer_ar = ?,
         sort_order = COALESCE(?, sort_order), is_visible = ?
     WHERE id = ?`,
    [data.question_en ?? '', data.question_ar ?? '', data.answer_en ?? '', data.answer_ar ?? '', data.sort_order ?? null, data.is_visible === false ? 0 : 1, id]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update FAQ', 'FAQ', id);
  return { id: Number(id), ...data };
}

export async function deleteFaq(id, actorUserId) {
  await query('DELETE FROM faqs WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete FAQ', 'FAQ', id);
  return { deleted: true };
}

/* ── Storefront Reviews / Testimonials ── */
export async function createReview(data, actorUserId) {
  return await withTransaction(async (conn) => {
    if (data.is_featured) {
      await conn.query('UPDATE reviews SET is_featured = 0');
    }
    const [res] = await conn.query(
      `INSERT INTO reviews (
        member_name_en, member_name_ar, member_role_en, member_role_ar,
        avatar_url, rating, quote_en, quote_ar, status, is_featured, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.member_name_en || data.member_name_ar || '',
        data.member_name_ar || data.member_name_en || '',
        data.member_role_en || '',
        data.member_role_ar || '',
        data.avatar_url || '',
        Math.min(5, Math.max(1, parseInt(data.rating, 10) || 5)),
        data.quote_en || data.quote_ar || '',
        data.quote_ar || data.quote_en || '',
        ['pending', 'approved', 'hidden'].includes(data.status) ? data.status : 'approved',
        data.is_featured ? 1 : 0,
        data.sort_order ?? 10
      ]
    );
    invalidateStorefrontCache();
    await recordAuditLog(actorUserId, 'Add testimonial review', 'Review', res.insertId);
    return { id: res.insertId, ...data };
  });
}

export async function updateReview(id, data, actorUserId) {
  return await withTransaction(async (conn) => {
    if (data.is_featured) {
      await conn.query('UPDATE reviews SET is_featured = 0 WHERE id != ?', [id]);
    }
    await conn.query(
      `UPDATE reviews
       SET member_name_en = COALESCE(?, member_name_en),
           member_name_ar = COALESCE(?, member_name_ar),
           member_role_en = COALESCE(?, member_role_en),
           member_role_ar = COALESCE(?, member_role_ar),
           avatar_url = COALESCE(?, avatar_url),
           rating = COALESCE(?, rating),
           quote_en = COALESCE(?, quote_en),
           quote_ar = COALESCE(?, quote_ar),
           status = COALESCE(?, status),
           is_featured = COALESCE(?, is_featured),
           sort_order = COALESCE(?, sort_order)
       WHERE id = ?`,
      [
        data.member_name_en ?? null,
        data.member_name_ar ?? null,
        data.member_role_en ?? null,
        data.member_role_ar ?? null,
        data.avatar_url ?? null,
        data.rating !== undefined ? Math.min(5, Math.max(1, parseInt(data.rating, 10) || 5)) : null,
        data.quote_en ?? null,
        data.quote_ar ?? null,
        data.status && ['pending', 'approved', 'hidden'].includes(data.status) ? data.status : null,
        data.is_featured !== undefined ? (data.is_featured ? 1 : 0) : null,
        data.sort_order ?? null,
        id
      ]
    );
    invalidateStorefrontCache();
    await recordAuditLog(actorUserId, 'Moderate/update review', 'Review', id, { status: data.status, featured: data.is_featured });
    return { id: Number(id), ...data };
  });
}

export async function deleteReview(id, actorUserId) {
  await query('DELETE FROM reviews WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete review', 'Review', id);
  return { deleted: true };
}

/* ── Per-Book Reader Reviews Moderation (book_ratings) ── */
async function syncBookApprovedRatingAggregate(conn, bookId) {
  const [agg] = await conn.query(
    `SELECT ROUND(AVG(rating), 2) AS avg_rating, COUNT(id) AS total_count
     FROM book_ratings
     WHERE book_id = ? AND status = 'approved'`,
    [bookId]
  );
  const avg = parseFloat(agg[0]?.avg_rating || 0);
  const cnt = parseInt(agg[0]?.total_count || 0, 10);
  await conn.query('UPDATE books SET rating = ?, ratings_count = ? WHERE id = ?', [avg, cnt, bookId]);
}

export async function moderateBookRating(id, { status, review, rating }, actorUserId) {
  return await withTransaction(async (conn) => {
    const [existing] = await conn.query('SELECT id, book_id FROM book_ratings WHERE id = ?', [id]);
    if (existing.length === 0) {
      const err = new Error('Book rating not found');
      err.status = 404;
      throw err;
    }
    const bookId = existing[0].book_id;
    await conn.query(
      `UPDATE book_ratings
       SET status = COALESCE(?, status),
           review = COALESCE(?, review),
           rating = COALESCE(?, rating)
       WHERE id = ?`,
      [
        status && ['pending', 'approved', 'hidden'].includes(status) ? status : null,
        review !== undefined ? review : null,
        rating !== undefined ? Math.min(5, Math.max(1, parseInt(rating, 10) || 5)) : null,
        id
      ]
    );
    await syncBookApprovedRatingAggregate(conn, bookId);
    invalidateStorefrontCache();
    await recordAuditLog(actorUserId, 'Moderate book rating', 'BookRating', id, { status });
    return { id: Number(id), status };
  });
}

export async function deleteBookRating(id, actorUserId) {
  return await withTransaction(async (conn) => {
    const [existing] = await conn.query('SELECT id, book_id FROM book_ratings WHERE id = ?', [id]);
    if (existing.length === 0) return { deleted: true };
    const bookId = existing[0].book_id;
    await conn.query('DELETE FROM book_ratings WHERE id = ?', [id]);
    await syncBookApprovedRatingAggregate(conn, bookId);
    invalidateStorefrontCache();
    await recordAuditLog(actorUserId, 'Delete book rating', 'BookRating', id);
    return { deleted: true };
  });
}

/* ── Book Catalogs / Categories CRUD + Reassign on Delete ── */
export async function createCategory(data, actorUserId) {
  const nameAr = String(data.name || data.name_ar || data.name_en || '').trim();
  const nameEn = String(data.name_en || data.name || '').trim();
  if (!nameAr && !nameEn) {
    const err = new Error('Category name is required');
    err.status = 400;
    throw err;
  }

  let slug = makeSlug(data.slug || nameEn || nameAr, 'catalog');
  const dupSlug = await query('SELECT id FROM categories WHERE slug = ?', [slug]);
  if (dupSlug.length > 0) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const res = await query(
    `INSERT INTO categories (name, name_en, slug, description, description_en, icon, image_url, sort_order, is_visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      nameAr || nameEn,
      nameEn || nameAr,
      slug,
      data.description || data.description_ar || '',
      data.description_en || '',
      data.icon || 'BookOpen',
      data.image_url || '',
      data.sort_order ?? 20,
      data.is_visible === false ? 0 : 1
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create book catalog/category', 'Category', res.insertId, { nameEn, nameAr });
  return { id: res.insertId, slug, name: nameAr || nameEn, name_en: nameEn || nameAr };
}

export async function updateCategory(id, data, actorUserId) {
  const nameAr = data.name ?? data.name_ar;
  const nameEn = data.name_en;
  let slug = data.slug ? makeSlug(data.slug, 'catalog') : null;
  if (slug) {
    const dup = await query('SELECT id FROM categories WHERE slug = ? AND id != ?', [slug, id]);
    if (dup.length > 0) slug = `${slug}-${id}`;
  }

  await query(
    `UPDATE categories
     SET name = COALESCE(?, name),
         name_en = COALESCE(?, name_en),
         slug = COALESCE(?, slug),
         description = COALESCE(?, description),
         description_en = COALESCE(?, description_en),
         icon = COALESCE(?, icon),
         image_url = COALESCE(?, image_url),
         sort_order = COALESCE(?, sort_order),
         is_visible = COALESCE(?, is_visible)
     WHERE id = ?`,
    [
      nameAr !== undefined ? String(nameAr).trim() : null,
      nameEn !== undefined ? String(nameEn).trim() : null,
      slug,
      data.description !== undefined ? data.description : (data.description_ar !== undefined ? data.description_ar : null),
      data.description_en !== undefined ? data.description_en : null,
      data.icon ?? null,
      data.image_url !== undefined ? data.image_url : null,
      data.sort_order ?? null,
      data.is_visible !== undefined ? (data.is_visible ? 1 : 0) : null,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update book catalog/category', 'Category', id);
  return { id: Number(id), ...data };
}

export async function deleteCategory(id, { reassignToCategoryId = null, forceUnassign = false } = {}, actorUserId) {
  const catId = parseInt(id, 10);
  const countRows = await query('SELECT COUNT(book_id) AS cnt FROM book_categories WHERE category_id = ?', [catId]);
  const bookCount = Number(countRows[0]?.cnt || 0);

  if (bookCount > 0 && !reassignToCategoryId && !forceUnassign) {
    const err = new Error(`This catalog contains ${bookCount} book(s). Choose another catalog to reassign them before deleting.`);
    err.status = 409;
    err.code = 'CATEGORY_HAS_BOOKS';
    err.details = { bookCount };
    throw err;
  }

  await withTransaction(async (conn) => {
    if (bookCount > 0 && reassignToCategoryId) {
      const targetId = parseInt(reassignToCategoryId, 10);
      if (targetId === catId) {
        const err = new Error('Target catalog must be different from the catalog being deleted');
        err.status = 400;
        throw err;
      }
      await conn.query(
        `INSERT IGNORE INTO book_categories (book_id, category_id)
         SELECT book_id, ? FROM book_categories WHERE category_id = ?`,
        [targetId, catId]
      );
    }
    await conn.query('DELETE FROM book_categories WHERE category_id = ?', [catId]);
    await conn.query('DELETE FROM categories WHERE id = ?', [catId]);
  });

  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete book catalog/category', 'Category', catId, {
    reassignedTo: reassignToCategoryId,
    bookCount
  });
  return { deleted: true, bookCount, reassignedTo: reassignToCategoryId };
}

/* ── News / Reading Lists CRUD ── */
export async function createNewsPost(data, actorUserId) {
  let slug = makeSlug(data.slug || data.title_en || data.title_ar, 'news');
  const dup = await query('SELECT id FROM news_posts WHERE slug = ?', [slug]);
  if (dup.length > 0) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const res = await query(
    `INSERT INTO news_posts (
      slug, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar,
      image_url, image_alt_en, image_alt_ar, link_url, published_at, sort_order, is_visible
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      data.title_en || data.title_ar || '',
      data.title_ar || data.title_en || '',
      data.excerpt_en || data.excerpt_ar || '',
      data.excerpt_ar || data.excerpt_en || '',
      data.body_en || '',
      data.body_ar || '',
      data.image_url || '',
      data.image_alt_en || '',
      data.image_alt_ar || '',
      data.link_url || `/news?post=${slug}`,
      data.published_at || new Date().toISOString().slice(0, 10),
      data.sort_order ?? 10,
      data.is_visible === false ? 0 : 1
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create news/reading list post', 'NewsPost', res.insertId);
  return { id: res.insertId, slug, ...data };
}

export async function updateNewsPost(id, data, actorUserId) {
  await query(
    `UPDATE news_posts
     SET title_en = COALESCE(?, title_en),
         title_ar = COALESCE(?, title_ar),
         excerpt_en = COALESCE(?, excerpt_en),
         excerpt_ar = COALESCE(?, excerpt_ar),
         body_en = COALESCE(?, body_en),
         body_ar = COALESCE(?, body_ar),
         image_url = COALESCE(?, image_url),
         image_alt_en = COALESCE(?, image_alt_en),
         image_alt_ar = COALESCE(?, image_alt_ar),
         link_url = COALESCE(?, link_url),
         published_at = COALESCE(?, published_at),
         sort_order = COALESCE(?, sort_order),
         is_visible = COALESCE(?, is_visible)
     WHERE id = ?`,
    [
      data.title_en ?? null,
      data.title_ar ?? null,
      data.excerpt_en ?? null,
      data.excerpt_ar ?? null,
      data.body_en ?? null,
      data.body_ar ?? null,
      data.image_url ?? null,
      data.image_alt_en ?? null,
      data.image_alt_ar ?? null,
      data.link_url ?? null,
      data.published_at ?? null,
      data.sort_order ?? null,
      data.is_visible !== undefined ? (data.is_visible ? 1 : 0) : null,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update news/reading list post', 'NewsPost', id);
  return { id: Number(id), ...data };
}

export async function deleteNewsPost(id, actorUserId) {
  await query('DELETE FROM news_posts WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete news/reading list post', 'NewsPost', id);
  return { deleted: true };
}

/* ── Footer Groups & Links CRUD ── */
export async function createFooterGroup(data, actorUserId) {
  const res = await query(
    'INSERT INTO footer_groups (title_en, title_ar, sort_order, is_visible) VALUES (?, ?, ?, ?)',
    [data.title_en || '', data.title_ar || '', data.sort_order ?? 10, data.is_visible === false ? 0 : 1]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create footer group', 'FooterGroup', res.insertId);
  return { id: res.insertId, ...data };
}

export async function updateFooterGroup(id, data, actorUserId) {
  await query(
    `UPDATE footer_groups
     SET title_en = COALESCE(?, title_en),
         title_ar = COALESCE(?, title_ar),
         sort_order = COALESCE(?, sort_order),
         is_visible = COALESCE(?, is_visible)
     WHERE id = ?`,
    [
      data.title_en ?? null,
      data.title_ar ?? null,
      data.sort_order ?? null,
      data.is_visible !== undefined ? (data.is_visible ? 1 : 0) : null,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update footer group', 'FooterGroup', id);
  return { id: Number(id), ...data };
}

export async function deleteFooterGroup(id, actorUserId) {
  await query('DELETE FROM footer_groups WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete footer group', 'FooterGroup', id);
  return { deleted: true };
}

export async function createFooterLink(data, actorUserId) {
  const res = await query(
    'INSERT INTO footer_links (group_id, label_en, label_ar, url, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?)',
    [data.group_id, data.label_en || '', data.label_ar || '', data.url || '/', data.sort_order ?? 10, data.is_visible === false ? 0 : 1]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Create footer link', 'FooterLink', res.insertId);
  return { id: res.insertId, ...data };
}

export async function updateFooterLink(id, data, actorUserId) {
  await query(
    `UPDATE footer_links
     SET group_id = COALESCE(?, group_id),
         label_en = COALESCE(?, label_en),
         label_ar = COALESCE(?, label_ar),
         url = COALESCE(?, url),
         sort_order = COALESCE(?, sort_order),
         is_visible = COALESCE(?, is_visible)
     WHERE id = ?`,
    [
      data.group_id ?? null,
      data.label_en ?? null,
      data.label_ar ?? null,
      data.url ?? null,
      data.sort_order ?? null,
      data.is_visible !== undefined ? (data.is_visible ? 1 : 0) : null,
      id
    ]
  );
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update footer link', 'FooterLink', id);
  return { id: Number(id), ...data };
}

export async function deleteFooterLink(id, actorUserId) {
  await query('DELETE FROM footer_links WHERE id = ?', [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Delete footer link', 'FooterLink', id);
  return { deleted: true };
}

/* ── Book storefront fields: visibility, catalog assignment, bilingual metadata ── */
export async function updateBookStorefront(id, data, actorUserId) {
  const bookId = parseInt(id, 10);
  await withTransaction(async (conn) => {
    const [exists] = await conn.query('SELECT id FROM books WHERE id = ?', [bookId]);
    if (exists.length === 0) {
      const err = new Error('Book not found');
      err.status = 404;
      err.code = 'BOOK_NOT_FOUND';
      throw err;
    }

    await conn.query(
      `UPDATE books
       SET is_visible = COALESCE(?, is_visible),
           title = COALESCE(?, title),
           title_en = COALESCE(?, title_en),
           description = COALESCE(?, description),
           description_en = COALESCE(?, description_en),
           cover_url = COALESCE(?, cover_url)
       WHERE id = ?`,
      [
        data.is_visible !== undefined ? (data.is_visible ? 1 : 0) : null,
        data.title ?? null,
        data.title_en ?? null,
        data.description ?? null,
        data.description_en ?? null,
        data.cover_url ?? null,
        bookId
      ]
    );

    if (Array.isArray(data.category_ids)) {
      const ids = data.category_ids.map((n) => parseInt(n, 10)).filter((n) => Number.isInteger(n) && n > 0);
      await conn.query('DELETE FROM book_categories WHERE book_id = ?', [bookId]);
      for (const catId of ids) {
        await conn.query('INSERT IGNORE INTO book_categories (book_id, category_id) VALUES (?, ?)', [bookId, catId]);
      }
    }
  });

  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update book storefront settings', 'Book', bookId, {
    is_visible: data.is_visible,
    category_ids: data.category_ids
  });
  return { id: bookId, ...data };
}
