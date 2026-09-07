import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type { Track } from '../data/mockSubjects';

export const COMBINATION_SUBJECT_COUNT = 3;

/**
 * Student combination profile — track (Arts/Science), university, and
 * chosen subject combination, collected once right after auth.
 *
 * MOCK/in-memory only — per PRD section 7/8, this is real "Profile
 * information" that belongs on the user's account and must persist
 * server-side once a backend exists. This context is the seam that
 * gets replaced.
 *
 * Subject count fixed at 3 — my assumption, matching the existing
 * CBT Setup ("up to 3") and Exam Simulation ("fixed 3") conventions
 * already built. Flag if JUPEB combinations should allow more.
 */
type StudentProfileContextValue = {
  track: Track | null;
  university: string | null;
  subjectIds: string[];
  isComplete: boolean;
  setTrack: (track: Track) => void;
  setUniversity: (university: string) => void;
  setSubjectIds: (ids: string[]) => void;
  reset: () => void;
};

const StudentProfileContext = createContext<StudentProfileContextValue | null>(null);

export function StudentProfileProvider({ children }: { children: React.ReactNode }) {
  const [track, setTrack] = useState<Track | null>(null);
  const [university, setUniversity] = useState<string | null>(null);
  const [subjectIds, setSubjectIds] = useState<string[]>([]);

  const isComplete = !!track && !!university && subjectIds.length === COMBINATION_SUBJECT_COUNT;

  const reset = useCallback(() => {
    setTrack(null);
    setUniversity(null);
    setSubjectIds([]);
  }, []);

  const value = useMemo(
    () => ({ track, university, subjectIds, isComplete, setTrack, setUniversity, setSubjectIds, reset }),
    [track, university, subjectIds, isComplete, reset]
  );

  return <StudentProfileContext.Provider value={value}>{children}</StudentProfileContext.Provider>;
}

export function useStudentProfile() {
  const ctx = useContext(StudentProfileContext);
  if (!ctx) throw new Error('useStudentProfile must be used within StudentProfileProvider');
  return ctx;
}
