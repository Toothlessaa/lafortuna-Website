export const categories = ['Agriculture', 'Food & Beverages', 'Clothing', 'Electronics', 'Household', 'Livestock', 'Vehicles', 'Services', 'Others'];
export const statuses = ['Available', 'Reserved', 'Sold'];

export type Listing = {
  id: number;
  title: string;
  price: number;
  photos: string[];
  category: string;
  description: string;
  location: string;
  seller: string;
  condition: string;
  status: string;
  mine?: boolean;
};

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`;

export const sampleListings: Listing[] = [
  { id: 1, title: 'Fresh tomatoes · 1 kg', price: 65, category: 'Agriculture', photos: [photo('1546094096-0df4bcaaa337')], seller: 'Lina Ramos', location: 'Purok 3', condition: 'Fresh', status: 'Available', description: 'Picked this morning. Bring a bag for pickup near the waiting shed.' },
  { id: 2, title: 'Wireless headphones', price: 850, category: 'Electronics', photos: [photo('1505740420928-5e560c06d30e')], seller: 'Carlo Reyes', location: 'Purok 1', condition: 'Used', status: 'Available', description: 'Includes a charging cable. You can try them before buying.' },
  { id: 3, title: 'Garden flowers · bunch', price: 120, category: 'Others', photos: ['/assets/flower 2.jpg', '/assets/flower intavas.jpg'], seller: '', mine: true, location: 'Purok 2', condition: 'Fresh', status: 'Available', description: 'Mixed seasonal flowers from our garden. Order a day ahead for larger bunches.' },
  { id: 4, title: 'Homemade bread', price: 95, category: 'Food & Beverages', photos: [photo('1509440159596-0249088772ff')], seller: 'Mila Santos', location: 'Purok 4', condition: 'Fresh', status: 'Available', description: 'One loaf per order. Baked every Saturday morning.' },
  { id: 5, title: 'City bicycle', price: 3200, category: 'Vehicles', photos: [photo('1485965120184-e220f721d03e')], seller: 'Jose Lim', location: 'Purok 3', condition: 'Used', status: 'Reserved', description: 'Recently serviced. Includes a spare inner tube.' },
  { id: 6, title: 'Lounge chair', price: 1450, category: 'Household', photos: [photo('1567538096630-e0c55bd6374c')], seller: '', mine: true, location: 'Purok 2', condition: 'Used', status: 'Sold', description: 'Lightly used indoor chair. Pickup only.' },
];
