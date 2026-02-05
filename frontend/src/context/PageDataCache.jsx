/**
 * PageDataCache context: keeps fetched page data when user switches tabs.
 * Data is shown from cache when returning to a tab until user clicks Refresh.
 * Key: pageId:mode:cityId (e.g. "data:city:la", "analytics:city:nyc").
 */
import { createContext, useContext, useState, useCallback } from 'react';

const PageDataCacheContext = createContext(null);

export function PageDataCacheProvider({ children }) {
  const [store, setStore] = useState({});

  const get = useCallback((key) => {
    const entry = store[key];
    return entry?.data;
  }, [store]);

  const set = useCallback((key, data) => {
    setStore((prev) => ({
      ...prev,
      [key]: { data, timestamp: Date.now() },
    }));
  }, []);

  const invalidate = useCallback((key) => {
    setStore((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const invalidateAll = useCallback(() => {
    setStore({});
  }, []);

  const value = { get, set, invalidate, invalidateAll };
  return (
    <PageDataCacheContext.Provider value={value}>
      {children}
    </PageDataCacheContext.Provider>
  );
}

export function usePageDataCache() {
  const ctx = useContext(PageDataCacheContext);
  if (!ctx) {
    return {
      get: () => undefined,
      set: () => {},
      invalidate: () => {},
      invalidateAll: () => {},
    };
  }
  return ctx;
}

/** Build cache key for a page: pageId:mode:cityId */
export function cacheKey(pageId, mode, cityId) {
  return `${pageId}:${mode}:${cityId || 'sim'}`;
}
