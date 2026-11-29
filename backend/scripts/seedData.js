// SAMPLE DATA for "npm run seed". Every record created from this file is marked isSeed: true,
// so it can be told apart from real records and removed with "npm run seed:reset".
//
// Photos are from Unsplash (free to use under the Unsplash License).
// Replace them with the hotel's own photos before any real deployment.
// The address, phone, and email are placeholders. Edit them in Admin > Hotel info.
// Tax rates in "charges" are PLACEHOLDERS: confirm the GST rates that apply to your hotel.

export const hotel = {
  "name": "Aurora Grand Hotel",
  "tagline": "Unhurried stays, honest food, and rooms that feel like yours.",
  "description": "Aurora Grand is a 40-room city hotel with a family-run feel. Guests come for quiet rooms, a restaurant that cooks from scratch every morning, and a front desk that remembers how you take your chai.",
  "heroImage": "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=70",
  "photos": [
    {
      "url": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=70",
      "caption": "Hotel entrance"
    },
    {
      "url": "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=70",
      "caption": "Lobby lounge"
    },
    {
      "url": "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=70",
      "caption": "Pool deck"
    },
    {
      "url": "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=70",
      "caption": "Restaurant"
    }
  ],
  "address": {
    "line1": "12 Sample Street",
    "city": "City Centre",
    "state": "Your State",
    "pincode": "000000",
    "country": "India"
  },
  "phone": "+91 00000 00000",
  "email": "stay@aurora-hotel.example",
  "checkInTime": "12:00 PM",
  "checkOutTime": "11:00 AM",
  "policies": [
    {
      "title": "Cancellation",
      "text": "Cancel free of charge up to 24 hours before check-in. Later cancellations are reviewed by the front desk."
    },
    {
      "title": "Identification",
      "text": "Every adult guest must show a valid government photo ID at check-in."
    },
    {
      "title": "Children",
      "text": "Children under 6 stay free when using existing bedding. Extra beds are available on request."
    },
    {
      "title": "Smoking",
      "text": "All rooms and indoor areas are non-smoking."
    },
    {
      "title": "Pets",
      "text": "Pets are not allowed, except assistance animals."
    }
  ],
  "restaurant": {
    "name": "Saffron Table",
    "cuisine": "North and South Indian, tandoor, and a short continental menu",
    "hours": "7:00 AM to 11:00 PM, every day",
    "description": "Our kitchen grinds its own masalas and bakes bread through the day. Breakfast is served until 10:30 AM. Room service follows restaurant hours."
  },
  "offers": [
    {
      "title": "Weekday breakfast for two",
      "description": "Stay in any Deluxe room from Monday to Thursday and breakfast for two is included."
    },
    {
      "title": "Long-stay savings",
      "description": "Stay five nights or more and ask the front desk about our long-stay rate."
    },
    {
      "title": "Party Kitchen for 25+ guests",
      "description": "Plan an event with our catering team and get a free dessert counter for gatherings of 25 or more."
    }
  ],
  "charges": {
    "roomTaxPercent": 12,
    "foodTaxPercent": 5,
    "roomDeliveryCharge": 30
  },
  "cancellationFreeHours": 24
};

export const rooms = [
  {
    "roomNumber": "101",
    "name": "Garden View Standard",
    "type": "Standard",
    "description": "A calm ground-floor room looking onto the garden. Good for short work trips and couples who want a quiet base.",
    "pricePerNight": 3200,
    "bedType": "Queen bed",
    "maxOccupancy": 2,
    "facilities": [
      "Free Wi-Fi",
      "Air conditioning",
      "LED TV",
      "Work desk",
      "Tea and coffee maker"
    ],
    "images": [
      "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1200&q=70"
    ],
    "isActive": true,
    "isFeatured": false
  },
  {
    "roomNumber": "105",
    "name": "Classic Twin Room",
    "type": "Standard",
    "description": "Two single beds, a large wardrobe, and plenty of desk space. Ideal for friends or colleagues.",
    "pricePerNight": 3400,
    "bedType": "Two single beds",
    "maxOccupancy": 2,
    "facilities": [
      "Free Wi-Fi",
      "Air conditioning",
      "LED TV",
      "Work desk",
      "Wardrobe"
    ],
    "images": [
      "https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1200&q=70"
    ],
    "isActive": true,
    "isFeatured": false
  },
  {
    "roomNumber": "201",
    "name": "Deluxe King Room",
    "type": "Deluxe",
    "description": "Our most-booked room: a king bed, blackout curtains, a rain shower, and a reading chair by the window.",
    "pricePerNight": 4800,
    "bedType": "King bed",
    "maxOccupancy": 2,
    "facilities": [
      "Free Wi-Fi",
      "Air conditioning",
      "Smart TV",
      "Rain shower",
      "Mini fridge",
      "Room service"
    ],
    "images": [
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=70"
    ],
    "isActive": true,
    "isFeatured": true
  },
  {
    "roomNumber": "204",
    "name": "Deluxe Balcony Room",
    "type": "Deluxe",
    "description": "A bright corner room with a private balcony and space for a third guest on a comfortable day bed.",
    "pricePerNight": 5600,
    "bedType": "King bed + day bed",
    "maxOccupancy": 3,
    "facilities": [
      "Free Wi-Fi",
      "Air conditioning",
      "Smart TV",
      "Private balcony",
      "Mini fridge",
      "Room service"
    ],
    "images": [
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=70"
    ],
    "isActive": true,
    "isFeatured": true
  },
  {
    "roomNumber": "301",
    "name": "Family Suite",
    "type": "Family",
    "description": "Two connected spaces: a king bedroom and a living area with a sofa bed. Families of four have room to spread out.",
    "pricePerNight": 7200,
    "bedType": "King bed + sofa bed",
    "maxOccupancy": 4,
    "facilities": [
      "Free Wi-Fi",
      "Air conditioning",
      "Two TVs",
      "Sofa bed",
      "Mini fridge",
      "Bathtub",
      "Room service"
    ],
    "images": [
      "https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=70"
    ],
    "isActive": true,
    "isFeatured": true
  },
  {
    "roomNumber": "401",
    "name": "Aurora Executive Suite",
    "type": "Suite",
    "description": "Top-floor suite with a separate lounge, a dining table for four, and a deep soaking tub.",
    "pricePerNight": 9500,
    "bedType": "King bed",
    "maxOccupancy": 2,
    "facilities": [
      "Free Wi-Fi",
      "Air conditioning",
      "Smart TV",
      "Separate lounge",
      "Bathtub",
      "Coffee machine",
      "Room service"
    ],
    "images": [
      "https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=70",
      "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=70"
    ],
    "isActive": true,
    "isFeatured": false
  }
];

export const categories = [
  {
    "name": "Veg",
    "slug": "veg",
    "description": "Vegetarian mains, starters, and breakfast."
  },
  {
    "name": "Non-Veg",
    "slug": "non-veg",
    "description": "Chicken, mutton, fish, and egg dishes."
  },
  {
    "name": "Beverages",
    "slug": "beverages",
    "description": "Hot and cold drinks."
  },
  {
    "name": "Desserts",
    "slug": "desserts",
    "description": "Indian sweets and ice creams."
  },
  {
    "name": "Party Kitchen",
    "slug": "party-kitchen",
    "description": "Platters and boxes for gatherings and events."
  }
];

// "category" is the category slug; the seed script swaps it for the real category id.
export const foodItems = [
  {
    "name": "Paneer Tikka",
    "description": "Cottage cheese cubes marinated in yoghurt and spices, charred in the tandoor.",
    "image": "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=800&q=70",
    "price": 280,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": true,
    "dietaryTags": [
      "Gluten-free"
    ],
    "allergens": [
      "Dairy"
    ],
    "category": "veg"
  },
  {
    "name": "Vegetable Dum Biryani",
    "description": "Basmati rice and seasonal vegetables slow-cooked with saffron. Served with raita.",
    "image": "https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?auto=format&fit=crop&w=800&q=70",
    "price": 260,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Dairy",
      "Nuts"
    ],
    "category": "veg"
  },
  {
    "name": "Dal Makhani",
    "description": "Black lentils simmered overnight with butter and cream.",
    "image": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=70",
    "price": 220,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": true,
    "dietaryTags": [
      "Gluten-free"
    ],
    "allergens": [
      "Dairy"
    ],
    "category": "veg"
  },
  {
    "name": "Masala Dosa",
    "description": "Crisp rice crepe with spiced potato, coconut chutney, and sambar.",
    "image": "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=70",
    "price": 160,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [
      "Vegan on request"
    ],
    "allergens": [],
    "category": "veg"
  },
  {
    "name": "Chicken Tikka Masala",
    "description": "Tandoor-grilled chicken in a tomato, butter, and fenugreek gravy.",
    "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=70",
    "price": 340,
    "isVeg": false,
    "isAvailable": true,
    "isPopular": true,
    "dietaryTags": [
      "Gluten-free"
    ],
    "allergens": [
      "Dairy"
    ],
    "category": "non-veg"
  },
  {
    "name": "Chicken Dum Biryani",
    "description": "Layered basmati rice and bone-in chicken, sealed and slow-cooked. Served with raita.",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=70",
    "price": 320,
    "isVeg": false,
    "isAvailable": true,
    "isPopular": true,
    "dietaryTags": [],
    "allergens": [
      "Dairy",
      "Nuts"
    ],
    "category": "non-veg"
  },
  {
    "name": "Mutton Rogan Josh",
    "description": "Slow-braised mutton in a Kashmiri chilli and fennel gravy.",
    "image": "https://images.unsplash.com/photo-1545247181-516773cae754?auto=format&fit=crop&w=800&q=70",
    "price": 420,
    "isVeg": false,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [
      "Gluten-free"
    ],
    "allergens": [
      "Dairy"
    ],
    "category": "non-veg"
  },
  {
    "name": "Coastal Fish Fry",
    "description": "Fish fillet in a red masala and semolina crust, pan-fried until crisp.",
    "image": "https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?auto=format&fit=crop&w=800&q=70",
    "price": 380,
    "isVeg": false,
    "isAvailable": false,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Fish",
      "Gluten"
    ],
    "category": "non-veg"
  },
  {
    "name": "Masala Chai",
    "description": "Assam tea brewed with milk, ginger, and cardamom.",
    "image": "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=70",
    "price": 60,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Dairy"
    ],
    "category": "beverages"
  },
  {
    "name": "Fresh Lime Soda",
    "description": "Sweet, salted, or mixed. Made to order.",
    "image": "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=70",
    "price": 80,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [
      "Vegan"
    ],
    "allergens": [],
    "category": "beverages"
  },
  {
    "name": "Cold Coffee",
    "description": "Chilled coffee blended with milk and a scoop of vanilla ice cream.",
    "image": "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=70",
    "price": 140,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Dairy"
    ],
    "category": "beverages"
  },
  {
    "name": "Gulab Jamun",
    "description": "Two warm milk dumplings soaked in rose and cardamom syrup.",
    "image": "https://images.unsplash.com/photo-1601303516534-bf4c4e8b7b6f?auto=format&fit=crop&w=800&q=70",
    "price": 110,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": true,
    "dietaryTags": [],
    "allergens": [
      "Dairy",
      "Gluten"
    ],
    "category": "desserts"
  },
  {
    "name": "Pista Kulfi",
    "description": "Slow-reduced milk frozen with pistachio and saffron.",
    "image": "https://images.unsplash.com/photo-1567206563064-6f60f40a2b57?auto=format&fit=crop&w=800&q=70",
    "price": 120,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [
      "Gluten-free"
    ],
    "allergens": [
      "Dairy",
      "Nuts"
    ],
    "category": "desserts"
  },
  {
    "name": "Veg Party Platter (serves 10)",
    "description": "Paneer tikka, hara bhara kebab, veg biryani, dal makhani, breads, salad, and raita.",
    "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=70",
    "price": 2400,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Dairy",
      "Gluten",
      "Nuts"
    ],
    "category": "party-kitchen"
  },
  {
    "name": "Non-Veg Party Platter (serves 10)",
    "description": "Chicken tikka, seekh kebab, chicken biryani, butter chicken, breads, salad, and raita.",
    "image": "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=70",
    "price": 3200,
    "isVeg": false,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Dairy",
      "Gluten",
      "Nuts"
    ],
    "category": "party-kitchen"
  },
  {
    "name": "Snack Box (per guest)",
    "description": "Samosa, sandwich, a sweet, and a juice. Minimum 20 boxes.",
    "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=70",
    "price": 180,
    "isVeg": true,
    "isAvailable": true,
    "isPopular": false,
    "dietaryTags": [],
    "allergens": [
      "Dairy",
      "Gluten"
    ],
    "category": "party-kitchen"
  }
];

export const services = [
  {
    "slug": "wi-fi",
    "name": "Wi-Fi",
    "icon": "wifi",
    "shortDescription": "Free high-speed Wi-Fi in every room and public area.",
    "details": "Connect up to four devices per room at no charge. The network name and password are printed on your key card sleeve. Ask the front desk if you need a wired connection for video calls.",
    "image": "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 0
  },
  {
    "slug": "parking",
    "name": "Parking",
    "icon": "parking",
    "shortDescription": "Covered parking for guests, free during your stay.",
    "details": "We have 30 covered spaces available on a first-come basis. Valet parking is offered from 8:00 AM to 10:00 PM. Two-wheeler parking is available near the side gate.",
    "image": "https://images.unsplash.com/photo-1506521781263-d8422e82f27a?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 1
  },
  {
    "slug": "restaurant",
    "name": "Restaurant",
    "icon": "restaurant",
    "shortDescription": "Saffron Table serves Indian and continental food all day.",
    "details": "Saffron Table is open from 7:00 AM to 11:00 PM. Breakfast is served until 10:30 AM. Hotel guests can order from the full menu online for room delivery or dine-in.",
    "image": "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 2
  },
  {
    "slug": "room-service",
    "name": "Room service",
    "icon": "room-service",
    "shortDescription": "Order the full restaurant menu to your room.",
    "details": "Room service follows restaurant hours. Order through this website or by dialling 9 from your room phone. Typical delivery time is 25 to 35 minutes.",
    "image": "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 3
  },
  {
    "slug": "housekeeping",
    "name": "Housekeeping",
    "icon": "housekeeping",
    "shortDescription": "Daily room cleaning and fresh towels.",
    "details": "Rooms are cleaned daily between 9:00 AM and 3:00 PM. Hang the privacy sign on your door if you prefer not to be disturbed, or ask for a different time at the front desk.",
    "image": "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 4
  },
  {
    "slug": "laundry",
    "name": "Laundry",
    "icon": "laundry",
    "shortDescription": "Same-day washing, ironing, and dry cleaning.",
    "details": "Leave clothes in the laundry bag before 10:00 AM for same-day return by 7:00 PM. The price list is in your room. Express service is available for an extra charge.",
    "image": "https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 5
  },
  {
    "slug": "banquet-hall",
    "name": "Banquet hall",
    "icon": "banquet",
    "shortDescription": "A hall for up to 150 guests, for weddings, meetings, and parties.",
    "details": "The Marigold Hall seats 150 guests theatre-style or 100 at round tables. It includes a sound system, projector, and stage. Pair it with our Party Kitchen for catering.",
    "image": "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 6
  },
  {
    "slug": "party-catering",
    "name": "Party catering",
    "icon": "catering",
    "shortDescription": "Party Kitchen menus for events at the hotel or at your venue.",
    "details": "Tell us the event date, guest count, and food preferences, and our catering team will send you a menu and quote. Requests need at least 3 days of notice.",
    "image": "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1200&q=70",
    "isActive": true,
    "sortOrder": 7
  }
];

// Sample reviewers get a random password nobody knows, so these accounts cannot be used to log in.
export const reviews = [
  {
    "reviewer": {
      "name": "Priya Sharma",
      "email": "seed.reviewer1@example.com",
      "phone": "9000000001"
    },
    "rating": 5,
    "comment": "Spotless Deluxe room and the quietest night of sleep I have had on a work trip. The dal makhani is worth the stay.",
    "createdAt": "2026-09-14T10:00:00Z"
  },
  {
    "reviewer": {
      "name": "Rahul Mehta",
      "email": "seed.reviewer2@example.com",
      "phone": "9000000002"
    },
    "rating": 4,
    "comment": "Family Suite had plenty of space for the kids. Check-in took a little long on a Friday evening.",
    "createdAt": "2026-08-30T10:00:00Z"
  },
  {
    "reviewer": {
      "name": "Ananya Kulkarni",
      "email": "seed.reviewer3@example.com",
      "phone": "9000000003"
    },
    "rating": 5,
    "comment": "We held our parents’ anniversary dinner in the banquet hall. The Party Kitchen team handled 60 guests without a hitch.",
    "createdAt": "2026-08-11T10:00:00Z"
  },
  {
    "reviewer": {
      "name": "Imran Hussain",
      "email": "seed.reviewer4@example.com",
      "phone": "9000000004"
    },
    "rating": 4,
    "comment": "Fast Wi-Fi and a proper work desk. Room service breakfast arrived hot and on time.",
    "createdAt": "2026-07-22T10:00:00Z"
  }
];
