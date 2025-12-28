'use client';

import React, { createContext, useContext, useState, ReactNode, useCallback, useMemo } from 'react';

interface HeaderState {
  stationName: string;
  stationCode: string;
  auditDate: string;
  auditorName: string;
  syncStatus: 'Online' | 'Offline' | 'Syncing';
}

interface HeaderContextType {
  headerState: HeaderState;
  setHeaderState: (state: Partial<HeaderState>) => void;
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

export const HeaderProvider = ({ children }: { children: ReactNode }) => {
  const [headerState, setHeaderStateInternal] = useState<HeaderState>({
    stationName: 'N/A',
    stationCode: 'N/A',
    auditDate: new Date().toISOString().split('T')[0], // Default to today
    auditorName: 'N/A',
    syncStatus: 'Offline', // Default offline
  });

  const setHeaderState = useCallback((newState: Partial<HeaderState>) => {
    setHeaderStateInternal(prevState => ({ ...prevState, ...newState }));
  }, []);

  const value = useMemo(() => ({ headerState, setHeaderState }), [headerState, setHeaderState]);

  return (
    <HeaderContext.Provider value={value}>
      {children}
    </HeaderContext.Provider>
  );
};

export const useHeader = () => {
  const context = useContext(HeaderContext);
  if (context === undefined) {
    throw new Error('useHeader must be used within a HeaderProvider');
  }
  return context;
};
