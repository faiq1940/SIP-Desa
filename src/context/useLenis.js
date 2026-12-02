import { useContext } from 'react';
import { LenisContext } from './lenisContextCore';

export function useLenis() {
  return useContext(LenisContext);
}
