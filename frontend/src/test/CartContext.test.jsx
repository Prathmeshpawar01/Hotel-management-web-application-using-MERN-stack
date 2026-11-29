import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { CartProvider, MAX_QUANTITY, useCart } from '../context/CartContext';

const paneer = { _id: 'a1', name: 'Paneer Tikka', price: 280, image: '', isVeg: true };
const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;

describe('Cart', () => {
  it('adds, merges, caps, and removes items', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => result.current.addItem(paneer));
    act(() => result.current.addItem(paneer, 2));
    expect(result.current.count).toBe(3);
    expect(result.current.lines).toHaveLength(1);

    act(() => result.current.setQuantity('a1', 999));
    expect(result.current.lines[0].quantity).toBe(MAX_QUANTITY);

    act(() => result.current.setQuantity('a1', 0));
    expect(result.current.lines).toHaveLength(0);
  });

  it('sends only ids and quantities to the server', () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => result.current.addItem(paneer, 2));
    expect(result.current.requestItems).toEqual([{ foodItem: 'a1', quantity: 2 }]);
  });

  it('survives a page refresh and ignores damaged saved data', () => {
    const first = renderHook(() => useCart(), { wrapper });
    act(() => first.result.current.addItem(paneer));
    first.unmount();
    expect(renderHook(() => useCart(), { wrapper }).result.current.count).toBe(1);

    localStorage.setItem('hotel-cart-v1', '{not json');
    expect(renderHook(() => useCart(), { wrapper }).result.current.count).toBe(0);
  });
});
