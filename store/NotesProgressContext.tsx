import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

/**
 * Study Notes reading-progress store. CONFIRMED this needs real
 * backend section-read tracking eventually — this is the MOCK stand-in.
 */
type NotesProgressContextValue = {
  completedByTopic: Record<string, Set<string>>;
  isSectionRead: (topicId: string, sectionId: string) => boolean;
  markSectionRead: (topicId: string, sectionId: string) => void;
};

const NotesProgressContext = createContext<NotesProgressContextValue | null>(null);

export function NotesProgressProvider({ children }: { children: React.ReactNode }) {
  const [completedByTopic, setCompletedByTopic] = useState<Record<string, Set<string>>>({
    nutrition: new Set(['intro-to-nutrition', 'classification-of-nutrients']),
  });

  const markSectionRead = useCallback((topicId: string, sectionId: string) => {
    setCompletedByTopic((prev) => {
      const next = new Set(prev[topicId] ?? []);
      next.add(sectionId);
      return { ...prev, [topicId]: next };
    });
  }, []);

  const isSectionRead = useCallback(
    (topicId: string, sectionId: string) => completedByTopic[topicId]?.has(sectionId) ?? false,
    [completedByTopic]
  );

  const value = useMemo(
    () => ({ completedByTopic, isSectionRead, markSectionRead }),
    [completedByTopic, isSectionRead, markSectionRead]
  );

  return <NotesProgressContext.Provider value={value}>{children}</NotesProgressContext.Provider>;
}

export function useNotesProgress() {
  const ctx = useContext(NotesProgressContext);
  if (!ctx) throw new Error('useNotesProgress must be used within NotesProgressProvider');
  return ctx;
}
