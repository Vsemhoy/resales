import { createContext, useContext } from 'react';

export const PageThemeContext = createContext('main');
export const usePageTheme = () => useContext(PageThemeContext);
