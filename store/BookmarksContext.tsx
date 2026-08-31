import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

/**
 * Bookmarks store.
 *
 * Confirmed: the "Favourites" star toggle on the Topic Questions screen
 * IS the same entity as the PRD's "Bookmarks" (Library row + PRD
 * section 10). One store, two entry points.
 *
 * MOCK: in-memory only, no persistence yet. Per PRD section 10,
 * bookmarks should sync to the account/backend and be available
 * offline — this store is the seam where that wiring goes later
 * (swap the useState below for a persisted/synced source).
 */
type BookmarksContextValue = {
  bookmarkedIds: Set<string>;
  isBookmarked: (id: string) => boolean;
  toggleBookmark: (id: string) => void;
};

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  const toggleBookmark = useCallback((id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const isBookmarked = useCallback((id: string) => bookmarkedIds.has(id), [bookmarkedIds]);

  const value = useMemo(
    () => ({ bookmarkedIds, isBookmarked, toggleBookmark }),
    [bookmarkedIds, isBookmarked, toggleBookmark]
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks() {
  const ctx = useContext(BookmarksContext);
  if (!ctx) throw new Error('useBookmarks must be used within BookmarksProvider');
  return ctx;
}
