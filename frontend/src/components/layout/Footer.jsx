import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useHotel } from '../../context/HotelContext';
import { NAV_ITEMS } from './navItems';

export default function Footer() {
  const { hotel } = useHotel();
  const address = hotel?.address;

  return (
    <footer className="bg-ink text-white/80">
      <div className="container-page grid gap-10 py-14 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl text-white">{hotel?.name || 'Aurora Grand Hotel'}</p>
          {hotel?.tagline && <p className="mt-3 max-w-xs text-sm">{hotel.tagline}</p>}
        </div>

        <div>
          <h2 className="text-lg text-white">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="hover:text-marigold">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-lg text-white">Contact</h2>
          {hotel ? (
            <ul className="mt-3 space-y-3 text-sm">
              <li className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-marigold" aria-hidden="true" />
                <span>
                  {address.line1}, {address.city}, {address.state} {address.pincode}, {address.country}
                </span>
              </li>
              <li className="flex gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-marigold" aria-hidden="true" />
                <a href={`tel:${hotel.phone.replace(/\s/g, '')}`} className="hover:text-marigold">
                  {hotel.phone}
                </a>
              </li>
              <li className="flex gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-marigold" aria-hidden="true" />
                <a href={`mailto:${hotel.email}`} className="hover:text-marigold">
                  {hotel.email}
                </a>
              </li>
            </ul>
          ) : (
            <p className="mt-3 text-sm">Contact details are loading.</p>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-xs text-white/60">
          © {new Date().getFullYear()} {hotel?.name || 'Aurora Grand Hotel'}. Academic project.
        </p>
      </div>
    </footer>
  );
}
