import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

/**
 * Bookmarks — REAL, stored in the Supabase `bookmarks` table (owner-only
 * via row-level security; see supabase/migrations/0002). They follow the
 * student across devices. `question_id` is the CMS question's id.
 *
 * Toggling is optimistic and rolled back if the write fails.
 */
type BookmarksContextValue = {
  loading: boolean;
  bookmarkedIds: Set<string>;
  isBookmarked: (id: string) => boolean;
  toggleBookmark: (id: string) => Promise<void>;
};

const BookmarksContext = createContext<BookmarksContextValue | null>(null);

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useAuth();
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    if (status === 'loading') return;
    const mine = ++requestId.current;
    if (!user) {
      setBookmarkedIds(new Set());
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from('bookmarks')
      .select('question_id')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (mine !== requestId.current) return;
        const rows = (data ?? []) as { question_id: string }[];
        setBookmarkedIds(new Set(rows.map((r) => r.question_id)));
        setLoading(false);
      });
  }, [status, user?.id]);

  const toggleBookmark = useCallback(
    async (id: string) => {
      if (!user) return;
      const had = bookmarkedIds.has(id);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (had) next.delete(id);
        else next.add(id);
        return next;
      });
      const { error } = had
        ? await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('question_id', id)
        : await supabase.from('bookmarks').insert({ user_id: user.id, question_id: id } as never);
      if (error) {
        // Roll back so the star never shows something that wasn't saved.
        setBookmarkedIds((prev) => {
          const next = new Set(prev);
          if (had) next.add(id);
          else next.delete(id);
          return next;
        });
      }
    },
    [user, bookmarkedIds]
  );

  const isBookmarked = useCallback((id: string) => bookmarkedIds.has(id), [bookmarkedIds]);

  const value = useMemo(
    () => ({ loading, bookmarkedIds, isBookmarked, toggleBookmark }),
    [loading, bookmarkedIds, isBookmarked, toggleBookmark]
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks() {
  const ctx = useContext(BookmarksContext);
  if (!ctx) throw new Error('useBookmarks must be used within BookmarksProvider');
  return ctx;
}
