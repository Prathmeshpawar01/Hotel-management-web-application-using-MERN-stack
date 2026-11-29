import { createContext, useContext } from 'react';
import useFetch from '../hooks/useFetch';
import { getHotelInfo } from '../api/hotelApi';

const HotelContext = createContext(null);

/** Loads hotel information once and shares it with the navbar, footer, and pages. */
export function HotelProvider({ children }) {
  const { data, loading, error, reload } = useFetch(getHotelInfo, []);

  return (
    <HotelContext.Provider value={{ hotel: data, loading, error, reload }}>
      {children}
    </HotelContext.Provider>
  );
}

export function useHotel() {
  const context = useContext(HotelContext);
  if (!context) throw new Error('useHotel must be used inside <HotelProvider>');
  return context;
}
