import React, { createContext, useContext, useState, useEffect } from 'react';

type ThemeMode = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Enforce consistent Danieli Corus Light Slate/White + Charcoal + Refractory Orange theme across all pages
  const [theme, setThemeState] = useState<ThemeMode>('light');

  useEffect(() => {
    localStorage.setItem('lims_theme', 'light');
    document.documentElement.classList.remove('dark');
  }, [theme]);

  const toggleTheme = () => {
    setThemeState('light');
  };

  const setTheme = () => {
    setThemeState('light');
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
