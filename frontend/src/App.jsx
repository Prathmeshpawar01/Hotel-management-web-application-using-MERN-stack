import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { HotelProvider } from './context/HotelContext';
import ScrollToTop from './components/layout/ScrollToTop';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <HotelProvider>
          <ScrollToTop />
          <AppRoutes />
        </HotelProvider>
      </CartProvider>
    </AuthProvider>
  );
}
