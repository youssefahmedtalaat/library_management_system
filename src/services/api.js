/**
 * Smart Library LMS Frontend API Client
 * Interfaces with the Node.js REST API (/api/v1)
 */

const API_BASE = '/api/v1';

export const STOREFRONT_UPDATED_EVENT = 'storefront:updated';

export function notifyStorefrontUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STOREFRONT_UPDATED_EVENT));
  }
}

function getToken() {
  try {
    return localStorage.getItem('library_token') || null;
  } catch {
    return null;
  }
}

async function request(endpoint, options = {}) {
  const token = getToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg = body?.error?.message || `HTTP error ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.code = body?.error?.code || 'API_ERROR';
    error.details = body?.error?.details || null;
    error.data = body;
    throw error;
  }

  return body?.data;
}

export const api = {
  // Authentication
  auth: {
    login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (userData) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    getMe: () => request('/auth/me')
  },

  // Public Storefront
  storefront: {
    getHome: (lang = 'en') => request(`/storefront/home?lang=${encodeURIComponent(lang)}`),
    getNews: (lang = 'en') => request(`/storefront/news?lang=${encodeURIComponent(lang)}`),
    subscribeNewsletter: (payload) =>
      request('/storefront/newsletter', { method: 'POST', body: JSON.stringify(payload) }),
    submitReview: (payload) =>
      request('/storefront/reviews', { method: 'POST', body: JSON.stringify(payload) })
  },

  // Catalog
  books: {
    list: (params = {}) => {
      const search = new URLSearchParams();
      if (params.q) search.append('q', params.q);
      if (params.category) search.append('category', params.category);
      if (params.availability) search.append('availability', params.availability);
      if (params.page) search.append('page', params.page);
      if (params.limit) search.append('limit', params.limit);
      if (params.includeHidden) search.append('includeHidden', 'true');
      const queryStr = search.toString();
      return request(`/books${queryStr ? `?${queryStr}` : ''}`);
    },
    get: (id) => request(`/books/${id}`),
    create: async (bookData) => {
      const res = await request('/books', { method: 'POST', body: JSON.stringify(bookData) });
      notifyStorefrontUpdated();
      return res;
    },
    update: async (id, bookData) => {
      const res = await request(`/books/${id}`, { method: 'PUT', body: JSON.stringify(bookData) });
      notifyStorefrontUpdated();
      return res;
    },
    delete: async (id) => {
      const res = await request(`/books/${id}`, { method: 'DELETE' });
      notifyStorefrontUpdated();
      return res;
    },
    uploadCover: (file) => {
      const fd = new FormData();
      fd.append('file', file);
      return request('/books/upload-cover', { method: 'POST', body: fd });
    },
    categories: (includeHidden = false) =>
      request(`/books/categories${includeHidden ? '?includeHidden=true' : ''}`),
    authors: () => request('/books/authors'),
    getRatings: (id) => request(`/books/${id}/ratings`),
    rate: async (id, ratingData) => {
      const res = await request(`/books/${id}/ratings`, { method: 'POST', body: JSON.stringify(ratingData) });
      notifyStorefrontUpdated();
      return res;
    }
  },

  // Circulation (Loans, Returns, Renewals)
  circulation: {
    listLoans: (params = {}) => {
      const search = new URLSearchParams();
      if (params.status) search.append('status', params.status);
      if (params.memberId) search.append('memberId', params.memberId);
      const queryStr = search.toString();
      return request(`/loans${queryStr ? `?${queryStr}` : ''}`);
    },
    issueLoan: (loanData) => request('/loans', { method: 'POST', body: JSON.stringify(loanData) }),
    returnLoan: (loanId) => request(`/loans/${loanId}/return`, { method: 'POST' }),
    renewLoan: (loanId) => request(`/loans/${loanId}/renew`, { method: 'POST' }),
    placeReservation: (resData) => request('/reservations', { method: 'POST', body: JSON.stringify(resData) }),
    checkoutCart: (bookIds) => request('/cart/checkout', { method: 'POST', body: JSON.stringify({ bookIds }) }),
    listReservations: (params = {}) => {
      const search = new URLSearchParams();
      if (params.bookId) search.append('bookId', params.bookId);
      if (params.status) search.append('status', params.status);
      const queryStr = search.toString();
      return request(`/reservations${queryStr ? `?${queryStr}` : ''}`);
    },
    cancelReservation: (id) => request(`/reservations/${id}/cancel`, { method: 'POST' }),
    listFines: (params = {}) => {
      const search = new URLSearchParams();
      if (params.status) search.append('status', params.status);
      const queryStr = search.toString();
      return request(`/fines${queryStr ? `?${queryStr}` : ''}`);
    },
    settleFine: (id) => request(`/fines/${id}/settle`, { method: 'POST' })
  },

  // Members
  members: {
    getMyLoans: (status) => request(`/members/me/loans${status ? `?status=${status}` : ''}`),
    getMyReservations: () => request('/members/me/reservations'),
    getMyFines: () => request('/members/me/fines'),
    search: (query) => request(`/members${query ? `?q=${encodeURIComponent(query)}` : ''}`),
    get: (id) => request(`/members/${id}`)
  },

  // AI Assistant
  ai: {
    ask: ({ prompt, message, locale, history, cart, lastResults }) =>
      request('/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          prompt: prompt || message,
          locale: locale || 'ar',
          history: Array.isArray(history) ? history : [],
          cart: Array.isArray(cart) ? cart : [],
          lastResults: Array.isArray(lastResults) ? lastResults : []
        })
      }),
    capabilities: () => request('/ai/capabilities')
  },

  // Admin & Storefront CMS
  admin: {
    getStaff: () => request('/admin/staff'),
    createStaff: (staffData) => request('/admin/staff', { method: 'POST', body: JSON.stringify(staffData) }),
    updateStaffStatus: (id, status) => request(`/admin/staff/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    getPolicies: () => request('/admin/policies'),
    updatePolicies: (policies) => request('/admin/policies', { method: 'PUT', body: JSON.stringify(policies) }),
    getAuditLogs: (params = {}) => {
      const search = new URLSearchParams();
      if (params.page) search.append('page', params.page);
      if (params.limit) search.append('limit', params.limit);
      if (params.action) search.append('action', params.action);
      const queryStr = search.toString();
      return request(`/admin/audit-logs${queryStr ? `?${queryStr}` : ''}`);
    },

    uploadImage: (file) => {
      const fd = new FormData();
      fd.append('file', file);
      return request('/admin/upload', { method: 'POST', body: fd });
    },

    storefront: {
      getBundle: () => request('/admin/storefront'),
      updateSettings: async (settings) => {
        const res = await request('/admin/storefront/settings', { method: 'PUT', body: JSON.stringify(settings) });
        notifyStorefrontUpdated();
        return res;
      },
      updateSections: async (sections) => {
        const res = await request('/admin/storefront/sections', { method: 'PUT', body: JSON.stringify({ sections }) });
        notifyStorefrontUpdated();
        return res;
      },
      updateHero: async (hero) => {
        const res = await request('/admin/storefront/hero', { method: 'PUT', body: JSON.stringify(hero) });
        notifyStorefrontUpdated();
        return res;
      },
      reorder: async (table, orderedIds) => {
        const res = await request('/admin/storefront/reorder', {
          method: 'POST',
          body: JSON.stringify({ table, orderedIds })
        });
        notifyStorefrontUpdated();
        return res;
      },

      // Nav items
      createNavItem: async (d) => { const r = await request('/admin/storefront/nav-items', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateNavItem: async (id, d) => { const r = await request(`/admin/storefront/nav-items/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteNavItem: async (id) => { const r = await request(`/admin/storefront/nav-items/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // Media assets
      createMedia: async (d) => { const r = await request('/admin/storefront/media', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateMedia: async (id, d) => { const r = await request(`/admin/storefront/media/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteMedia: async (id) => { const r = await request(`/admin/storefront/media/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // Counters
      createCounter: async (d) => { const r = await request('/admin/storefront/counters', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateCounter: async (id, d) => { const r = await request(`/admin/storefront/counters/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteCounter: async (id) => { const r = await request(`/admin/storefront/counters/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // Reimagined tabs
      createTab: async (d) => { const r = await request('/admin/storefront/tabs', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateTab: async (id, d) => { const r = await request(`/admin/storefront/tabs/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteTab: async (id) => { const r = await request(`/admin/storefront/tabs/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // FAQs
      createFaq: async (d) => { const r = await request('/admin/storefront/faqs', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateFaq: async (id, d) => { const r = await request(`/admin/storefront/faqs/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteFaq: async (id) => { const r = await request(`/admin/storefront/faqs/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // Reviews & Book Ratings Moderation
      createReview: async (d) => { const r = await request('/admin/storefront/reviews', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateReview: async (id, d) => { const r = await request(`/admin/storefront/reviews/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteReview: async (id) => { const r = await request(`/admin/storefront/reviews/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },
      updateBookRating: async (id, d) => { const r = await request(`/admin/storefront/book-ratings/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteBookRating: async (id) => { const r = await request(`/admin/storefront/book-ratings/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // Categories / Book Catalogs
      createCategory: async (d) => { const r = await request('/admin/storefront/categories', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateCategory: async (id, d) => { const r = await request(`/admin/storefront/categories/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteCategory: async (id, { reassignTo = null, force = false } = {}) => {
        const qs = new URLSearchParams();
        if (reassignTo) qs.append('reassignTo', reassignTo);
        if (force) qs.append('force', 'true');
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        const r = await request(`/admin/storefront/categories/${id}${suffix}`, { method: 'DELETE' });
        notifyStorefrontUpdated();
        return r;
      },

      // News
      createNews: async (d) => { const r = await request('/admin/storefront/news', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateNews: async (id, d) => { const r = await request(`/admin/storefront/news/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteNews: async (id) => { const r = await request(`/admin/storefront/news/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },

      // Footer groups & links
      createFooterGroup: async (d) => { const r = await request('/admin/storefront/footer-groups', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateFooterGroup: async (id, d) => { const r = await request(`/admin/storefront/footer-groups/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteFooterGroup: async (id) => { const r = await request(`/admin/storefront/footer-groups/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; },
      createFooterLink: async (d) => { const r = await request('/admin/storefront/footer-links', { method: 'POST', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      updateFooterLink: async (id, d) => { const r = await request(`/admin/storefront/footer-links/${id}`, { method: 'PUT', body: JSON.stringify(d) }); notifyStorefrontUpdated(); return r; },
      deleteFooterLink: async (id) => { const r = await request(`/admin/storefront/footer-links/${id}`, { method: 'DELETE' }); notifyStorefrontUpdated(); return r; }
    }
  }
};
