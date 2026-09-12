import React from 'react';
import { BookmarksProvider } from './BookmarksContext';
import { StreakProvider } from './StreakContext';
import { NotesProgressProvider } from './NotesProgressContext';
import { PremiumProvider } from './PremiumContext';
import { CbtSessionProvider } from './CbtSessionContext';
import { StudentProfileProvider } from './StudentProfileContext';
import { AuthProvider } from './AuthContext';
import { CbtHistoryProvider } from './CbtHistoryContext';
import { NotificationsProvider } from './NotificationsContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <StreakProvider>
        <PremiumProvider>
          <StudentProfileProvider>
            <BookmarksProvider>
              <NotesProgressProvider>
                <NotificationsProvider>
                  <CbtHistoryProvider>
                    <CbtSessionProvider>{children}</CbtSessionProvider>
                  </CbtHistoryProvider>
                </NotificationsProvider>
              </NotesProgressProvider>
            </BookmarksProvider>
          </StudentProfileProvider>
        </PremiumProvider>
      </StreakProvider>
    </AuthProvider>
  );
}
