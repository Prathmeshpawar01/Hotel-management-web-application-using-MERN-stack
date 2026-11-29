import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import RoomSearchBar from '../components/rooms/RoomSearchBar';
import { addDaysISO, todayISO } from '../utils/format';

describe('RoomSearchBar', () => {
  it('blocks a check-in date in the past', () => {
    const onSearch = vi.fn();
    render(<MemoryRouter><RoomSearchBar onSearch={onSearch} /></MemoryRouter>);

    fireEvent.change(screen.getByLabelText('Check-in'), { target: { value: addDaysISO(todayISO(), -1) } });
    fireEvent.click(screen.getByRole('button', { name: /search rooms/i }));

    expect(screen.getByText('Check-in cannot be in the past.')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('sends valid filters', () => {
    const onSearch = vi.fn();
    render(<MemoryRouter><RoomSearchBar onSearch={onSearch} /></MemoryRouter>);
    const checkIn = addDaysISO(todayISO(), 5);

    fireEvent.change(screen.getByLabelText('Check-in'), { target: { value: checkIn } });
    fireEvent.click(screen.getByRole('button', { name: /search rooms/i }));

    expect(onSearch).toHaveBeenCalledWith({ checkIn, checkOut: addDaysISO(checkIn, 1), guests: '2' });
  });
});
