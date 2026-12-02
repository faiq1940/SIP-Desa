import { createContext } from 'react';

export const LenisContext = createContext({
  getLenis: () => null,
  isScrolled: false,
  scrollTo: () => {},
  lockScroll: () => {},
  unlockScroll: () => {},
  refreshScroll: () => {},
});
