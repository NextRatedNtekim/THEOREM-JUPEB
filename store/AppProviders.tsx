import React from 'react';
import { BookmarksProvider } from './BookmarksContext';
import { StreakProvider } from './StreakContext';
import { NotesProgressProvider } from './NotesProgressContext';
import { PremiumProvider } from './PremiumContext';
import { CbtSessionProvider } from './CbtSessionContext';
import { StudentProfileProvider } from './StudentProfileContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <StreakProvider>
      <PremiumProvider>
        <StudentProfileProvider>
          <BookmarksProvider>
            <NotesProgressProvider>
              <CbtSessionProvider>{children}</CbtSessionProvider>
            </NotesProgressProvider>
          </BookmarksProvider>
        </StudentProfileProvider>
      </PremiumProvider>
    </StreakProvider>
  );
}
