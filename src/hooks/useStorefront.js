import { useState, useEffect, useCallback, useMemo } from 'react';
import { api, STOREFRONT_UPDATED_EVENT } from '../services/api';

const WISHLIST_KEY = 'library_saved_books';

function readWishlist() {
  try {
    const raw = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((item) => item && item.id != null) : [];
  } catch {
    return [];
  }
}

/**
 * Loads the dynamic Storefront payload for the active language, re-fetches
 * automatically whenever admin mutations fire `storefront:updated`, syncs
 * document title/meta/favicon, and manages the "Saved Books" wishlist.
 */
export function useStorefront(lang = 'en') {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [savedBooks, setSavedBooks] = useState(readWishlist);

  const reload = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  useEffect(() => {
    const onUpdate = () => reload();
    window.addEventListener(STOREFRONT_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(STOREFRONT_UPDATED_EVENT, onUpdate);
  }, [reload]);

  useEffect(() => {
    let active = true;

    api.storefront
      .getHome(lang)
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load storefront');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lang, refreshTick]);

  // Sync dynamic document <title>, meta description, and favicon from site_settings
  useEffect(() => {
    if (!data?.brand) return;
    if (data.brand.siteTitle) {
      document.title = data.brand.siteTitle;
    }
    if (data.brand.siteDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', data.brand.siteDescription);
    }
    if (data.brand.faviconUrl) {
      let iconEl = document.querySelector('link[rel="icon"]');
      if (!iconEl) {
        iconEl = document.createElement('link');
        iconEl.setAttribute('rel', 'icon');
        document.head.appendChild(iconEl);
      }
      iconEl.setAttribute('href', data.brand.faviconUrl);
    }
  }, [data]);

  // Persist wishlist
  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(savedBooks));
    } catch {
      /* ignore storage errors */
    }
  }, [savedBooks]);

  const savedIds = useMemo(
    () => new Set(savedBooks.map((b) => Number(b.id))),
    [savedBooks]
  );

  const toggleSavedBook = useCallback((book) => {
    if (!book || book.id == null) return false;
    let added = false;
    setSavedBooks((prev) => {
      const exists = prev.some((item) => Number(item.id) === Number(book.id));
      if (exists) {
        added = false;
        return prev.filter((item) => Number(item.id) !== Number(book.id));
      }
      added = true;
      return [book, ...prev];
    });
    return added;
  }, []);

  const clearSavedBooks = useCallback(() => {
    setSavedBooks([]);
  }, []);

  return {
    storefront: data,
    loading,
    error,
    reload,
    savedBooks,
    savedIds,
    toggleSavedBook,
    clearSavedBooks
  };
}
