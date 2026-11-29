import {
  Car,
  ChefHat,
  ConciergeBell,
  Shirt,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  Wifi,
} from 'lucide-react';

/** Maps the `icon` text stored in the database to an icon component. */
const SERVICE_ICONS = {
  wifi: Wifi,
  parking: Car,
  restaurant: UtensilsCrossed,
  'room-service': ConciergeBell,
  housekeeping: Sparkles,
  laundry: Shirt,
  banquet: Users,
  catering: ChefHat,
};

export function getServiceIcon(name) {
  return SERVICE_ICONS[name] || Star;
}
