import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'hotel-cart-v1';
export const MAX_QUANTITY = 20;

/** Reads the saved cart. Anything unexpected is ignored rather than crashing the page. */
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return [];
    return saved.filter((line) => typeof line?.foodItem === 'string' && Number.isInteger(line.quantity) && line.quantity > 0);
  } catch {
    return [];
  }
}

/**
 * The cart lives in the browser (and survives a page refresh). It stores ids, quantities,
 * and display details only. Real prices and totals always come from the server's quote.
 */
export function CartProvider({ children }) {
  const [lines, setLines] = useState(loadCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage can be full or blocked; the cart still works for this visit.
    }
  }, [lines]);

  const addItem = useCallback((item, quantity = 1) => {
    setLines((current) => {
      const existing = current.find((line) => line.foodItem === item._id);
      if (existing) {
        return current.map((line) =>
          line.foodItem === item._id ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + quantity) } : line
        );
      }
      return [
        ...current,
        { foodItem: item._id, name: item.name, price: item.price, image: item.image, isVeg: item.isVeg, quantity: Math.min(MAX_QUANTITY, quantity) },
      ];
    });
  }, []);

  const setQuantity = useCallback((foodItem, quantity) => {
    setLines((current) =>
      quantity <= 0
        ? current.filter((line) => line.foodItem !== foodItem)
        : current.map((line) => (line.foodItem === foodItem ? { ...line, quantity: Math.min(MAX_QUANTITY, quantity) } : line))
    );
  }, []);

  const removeItem = useCallback((foodItem) => setLines((current) => current.filter((line) => line.foodItem !== foodItem)), []);
  const clearCart = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      addItem,
      setQuantity,
      removeItem,
      clearCart,
      /** The only thing sent to the server: ids and quantities. */
      requestItems: lines.map(({ foodItem, quantity }) => ({ foodItem, quantity })),
    }),
    [lines, addItem, setQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}
