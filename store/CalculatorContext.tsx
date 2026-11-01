import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CalculatorModal } from '../components/calculator/CalculatorModal';

/**
 * One calculator for the whole app. Any screen calls `useCalculator().open()`
 * (CBT, Read Mode, Practice, Library…). The modal lives here, above the
 * navigation stack, so it opens over whatever the student is doing and
 * keeps its numbers if they close and reopen it.
 */
type CalculatorContextValue = { open: () => void; close: () => void };

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export function CalculatorProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <CalculatorContext.Provider value={value}>
      {children}
      <CalculatorModal visible={visible} onClose={close} />
    </CalculatorContext.Provider>
  );
}

export function useCalculator() {
  const ctx = useContext(CalculatorContext);
  if (!ctx) throw new Error('useCalculator must be used within CalculatorProvider');
  return ctx;
}
