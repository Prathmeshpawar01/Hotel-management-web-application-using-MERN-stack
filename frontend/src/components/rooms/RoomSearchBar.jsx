import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { addDaysISO, todayISO } from '../../utils/format';

export const ROOM_TYPES = ['Standard', 'Deluxe', 'Suite', 'Family'];

/**
 * Room search form: dates, guests, room type, and an optional budget.
 * If `onSearch` is given it receives the filters; otherwise it navigates to /rooms.
 * The backend repeats every check, so this validation is only for user convenience.
 */
export default function RoomSearchBar({ initial = {}, onSearch, showBudget = true, className = '' }) {
  const navigate = useNavigate();
  const today = todayISO();
  const [form, setForm] = useState({
    checkIn: initial.checkIn || '',
    checkOut: initial.checkOut || '',
    guests: initial.guests || '2',
    type: initial.type || '',
    maxPrice: initial.maxPrice || '',
  });
  const [errors, setErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      // Keep check-out after check-in automatically.
      if (name === 'checkIn' && value && (!next.checkOut || next.checkOut <= value)) {
        next.checkOut = addDaysISO(value, 1);
      }
      return next;
    });
  }

  function validate() {
    const found = {};
    if (form.checkIn && form.checkIn < today) found.checkIn = 'Check-in cannot be in the past.';
    if (form.checkIn && !form.checkOut) found.checkOut = 'Choose a check-out date.';
    if (form.checkOut && !form.checkIn) found.checkIn = 'Choose a check-in date.';
    if (form.checkIn && form.checkOut && form.checkOut <= form.checkIn) {
      found.checkOut = 'Check-out must be after check-in.';
    }
    const guests = Number(form.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > 10) found.guests = 'Enter 1 to 10 guests.';
    if (form.maxPrice && Number(form.maxPrice) <= 0) found.maxPrice = 'Enter a budget above zero.';
    return found;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const params = Object.fromEntries(Object.entries(form).filter(([, value]) => value !== ''));
    if (onSearch) onSearch(params);
    else navigate(`/rooms?${new URLSearchParams(params).toString()}`);
  }

  const fieldProps = (name) => ({
    id: `search-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `search-${name}-error` : undefined,
    className: `field ${errors[name] ? 'border-chili' : ''}`,
  });

  const errorText = (name) =>
    errors[name] && (
      <p id={`search-${name}-error`} className="mt-1 text-xs text-chili">
        {errors[name]}
      </p>
    );

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={`grid gap-4 rounded-lg bg-white p-5 shadow-lg shadow-ink/10 sm:grid-cols-2 ${
        showBudget ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
      } ${className}`}
    >
      <div>
        <label htmlFor="search-checkIn" className="label">Check-in</label>
        <input type="date" min={today} {...fieldProps('checkIn')} />
        {errorText('checkIn')}
      </div>
      <div>
        <label htmlFor="search-checkOut" className="label">Check-out</label>
        <input type="date" min={form.checkIn ? addDaysISO(form.checkIn, 1) : today} {...fieldProps('checkOut')} />
        {errorText('checkOut')}
      </div>
      <div>
        <label htmlFor="search-guests" className="label">Guests</label>
        <input type="number" min="1" max="10" inputMode="numeric" {...fieldProps('guests')} />
        {errorText('guests')}
      </div>
      <div>
        <label htmlFor="search-type" className="label">Room type</label>
        <select {...fieldProps('type')}>
          <option value="">Any type</option>
          {ROOM_TYPES.map((type) => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </div>
      {showBudget && (
        <div>
          <label htmlFor="search-maxPrice" className="label">Max price per night</label>
          <input type="number" min="1" step="100" inputMode="numeric" placeholder="Any" {...fieldProps('maxPrice')} />
          {errorText('maxPrice')}
        </div>
      )}
      <div className="flex items-end">
        <button type="submit" className="btn btn-primary w-full">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search rooms
        </button>
      </div>
    </form>
  );
}
