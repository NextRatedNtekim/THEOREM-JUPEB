import React from 'react';
import { BookmarksProvider } from './BookmarksContext';
import { PremiumProvider } from './PremiumContext';
import { CbtSessionProvider } from './CbtSessionContext';
import { StudentProfileProvider } from './StudentProfileContext';
import { CombinationProvider } from './CombinationContext';
import { AuthProvider } from './AuthContext';
import { CbtHistoryProvider } from './CbtHistoryContext';
import { NotificationsProvider } from './NotificationsContext';
import { ThemeProvider } from './ThemeContext';
import { CalculatorProvider } from './CalculatorContext';
import { ImageZoomProvider } from './ImageZoomContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <CalculatorProvider>
      <ImageZoomProvider>
      <AuthProvider>
        <PremiumProvider>
          <CombinationProvider>
            <StudentProfileProvider>
              <BookmarksProvider>
                <NotificationsProvider>
                  <CbtHistoryProvider>
                    <CbtSessionProvider>{children}</CbtSessionProvider>
                  </CbtHistoryProvider>
                </NotificationsProvider>
              </BookmarksProvider>
            </StudentProfileProvider>
          </CombinationProvider>
        </PremiumProvider>
      </AuthProvider>
      </ImageZoomProvider>
      </CalculatorProvider>
    </ThemeProvider>
  );
}
