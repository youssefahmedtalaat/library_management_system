import * as storefrontService from './storefront.service.js';
import { successResponse, errorResponse } from '../../utils/response.js';

/**
 * Lightweight in-memory sliding-window rate limiter for public write endpoints
 * (newsletter signup & member review submission).
 */
const rateBuckets = new Map();

export function publicWriteLimiter(maxRequests = 8, windowMs = 60 * 1000) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'local';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      return errorResponse(
        res,
        'Too many requests. Please wait a moment and try again.',
        'RATE_LIMITED',
        429
      );
    }
    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}

/* ─── Public Storefront Handlers ─── */

export async function getHome(req, res, next) {
  try {
    const lang = req.query.lang === 'ar' ? 'ar' : 'en';
    const payload = await storefrontService.getHomePayload(lang);
    return successResponse(res, payload);
  } catch (err) {
    next(err);
  }
}

export async function getPublicNews(req, res, next) {
  try {
    const lang = req.query.lang === 'ar' ? 'ar' : 'en';
    const posts = await storefrontService.listPublicNews(lang);
    return successResponse(res, posts);
  } catch (err) {
    next(err);
  }
}

export async function postNewsletter(req, res, next) {
  try {
    const { email, source, locale } = req.body || {};
    if (!email) {
      return errorResponse(res, 'Email address is required', 'VALIDATION_ERROR', 400);
    }
    const result = await storefrontService.subscribeNewsletter({ email, source, locale });
    return successResponse(res, result, 201);
  } catch (err) {
    next(err);
  }
}

export async function postPublicReview(req, res, next) {
  try {
    const { memberName, memberRole, rating, quote } = req.body || {};
    const resolvedName = (memberName && String(memberName).trim()) || req.user?.full_name || '';
    const result = await storefrontService.submitMemberReview({
      userId: req.user?.id || null,
      memberName: resolvedName,
      memberRole: memberRole || '',
      rating,
      quote
    });
    return successResponse(res, result, 201, {
      message: 'Review submitted and awaiting moderation'
    });
  } catch (err) {
    next(err);
  }
}

/* ─── Admin Storefront & Upload Handlers ─── */

export async function handleUpload(req, res) {
  return successResponse(res, req.uploadedAsset, 201);
}

export async function getAdminBundle(_req, res, next) {
  try {
    const bundle = await storefrontService.getAdminStorefrontBundle();
    return successResponse(res, bundle);
  } catch (err) {
    next(err);
  }
}

export async function putSiteSettings(req, res, next) {
  try {
    const result = await storefrontService.updateSiteSettings(req.body, req.user?.id);
    return successResponse(res, result);
  } catch (err) {
    next(err);
  }
}

export async function putHomepageSections(req, res, next) {
  try {
    const sections = Array.isArray(req.body?.sections) ? req.body.sections : req.body;
    const result = await storefrontService.updateHomepageSections(sections, req.user?.id);
    return successResponse(res, result);
  } catch (err) {
    next(err);
  }
}

export async function putHero(req, res, next) {
  try {
    const result = await storefrontService.updateHeroContent(req.body || {}, req.user?.id);
    return successResponse(res, result);
  } catch (err) {
    next(err);
  }
}

export async function postReorder(req, res, next) {
  try {
    const { table, orderedIds } = req.body || {};
    if (!table || !Array.isArray(orderedIds)) {
      return errorResponse(res, 'table and orderedIds array are required', 'VALIDATION_ERROR', 400);
    }
    const result = await storefrontService.reorderRecords(table, orderedIds, req.user?.id);
    return successResponse(res, result);
  } catch (err) {
    next(err);
  }
}

/* Navbar Items */
export async function postNavItem(req, res, next) {
  try {
    if (!req.body?.label_en && !req.body?.label_ar) {
      return errorResponse(res, 'Menu label is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createNavItem(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putNavItem(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateNavItem(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeNavItem(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteNavItem(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Media Assets */
export async function postMediaAsset(req, res, next) {
  try {
    if (!req.body?.image_url) {
      return errorResponse(res, 'Image URL is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createMediaAsset(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putMediaAsset(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateMediaAsset(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeMediaAsset(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteMediaAsset(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Counters */
export async function postCounter(req, res, next) {
  try {
    if (!req.body?.label_en && !req.body?.label_ar) {
      return errorResponse(res, 'Counter label is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createCounter(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putCounter(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateCounter(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeCounter(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteCounter(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Reimagined Tabs */
export async function postReimaginedTab(req, res, next) {
  try {
    if (!req.body?.title_en && !req.body?.title_ar) {
      return errorResponse(res, 'Tab title is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createReimaginedTab(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putReimaginedTab(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateReimaginedTab(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeReimaginedTab(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteReimaginedTab(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* FAQs */
export async function postFaq(req, res, next) {
  try {
    if (!req.body?.question_en && !req.body?.question_ar) {
      return errorResponse(res, 'Question is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createFaq(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putFaq(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateFaq(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeFaq(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteFaq(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Reviews / Testimonials */
export async function postReview(req, res, next) {
  try {
    if (!req.body?.quote_en && !req.body?.quote_ar) {
      return errorResponse(res, 'Review text is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createReview(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putReview(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateReview(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeReview(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteReview(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Per-Book Ratings Moderation */
export async function putBookRating(req, res, next) {
  try {
    return successResponse(res, await storefrontService.moderateBookRating(req.params.id, req.body || {}, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeBookRating(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteBookRating(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Categories / Book Catalogs */
export async function postCategory(req, res, next) {
  try {
    return successResponse(res, await storefrontService.createCategory(req.body || {}, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putCategory(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateCategory(req.params.id, req.body || {}, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeCategory(req, res, next) {
  try {
    const reassignToCategoryId = req.query.reassignTo || req.body?.reassignToCategoryId || null;
    const forceUnassign = req.query.force === 'true' || Boolean(req.body?.forceUnassign);
    return successResponse(
      res,
      await storefrontService.deleteCategory(
        req.params.id,
        { reassignToCategoryId, forceUnassign },
        req.user?.id
      )
    );
  } catch (err) { next(err); }
}

/* News Posts */
export async function postNewsPost(req, res, next) {
  try {
    if (!req.body?.title_en && !req.body?.title_ar) {
      return errorResponse(res, 'News title is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createNewsPost(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putNewsPost(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateNewsPost(req.params.id, req.body, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeNewsPost(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteNewsPost(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}

/* Footer Groups & Links */
export async function postFooterGroup(req, res, next) {
  try {
    return successResponse(res, await storefrontService.createFooterGroup(req.body || {}, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putFooterGroup(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateFooterGroup(req.params.id, req.body || {}, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeFooterGroup(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteFooterGroup(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}
export async function postFooterLink(req, res, next) {
  try {
    if (!req.body?.group_id) {
      return errorResponse(res, 'group_id is required', 'VALIDATION_ERROR', 400);
    }
    return successResponse(res, await storefrontService.createFooterLink(req.body, req.user?.id), 201);
  } catch (err) { next(err); }
}
export async function putFooterLink(req, res, next) {
  try {
    return successResponse(res, await storefrontService.updateFooterLink(req.params.id, req.body || {}, req.user?.id));
  } catch (err) { next(err); }
}
export async function removeFooterLink(req, res, next) {
  try {
    return successResponse(res, await storefrontService.deleteFooterLink(req.params.id, req.user?.id));
  } catch (err) { next(err); }
}
