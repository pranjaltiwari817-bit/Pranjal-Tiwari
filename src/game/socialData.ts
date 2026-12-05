import { ContactProfile, PhoneMessage, PhoneNotification, SocialPost } from './types';

export interface BrowserArticle {
  id: string;
  title: string;
  domain: string;
  category: 'City News' | 'Auto Guide' | 'Tips & Tricks' | 'Business';
  summary: string;
  details: string;
}

export interface VideoReel {
  id: string;
  title: string;
  creator: string;
  city: string;
  durationSec: number;
  views: string;
  themeColor: string;
  accentColor: string;
  caption: string;
}

const CONTACT_SEEDS: Array<{
  name: string;
  city: ContactProfile['city'];
  role: string;
  personality: string;
  avatarColor: string;
  shirtColor: string;
  friendship: number;
  offsetX: number;
  offsetZ: number;
}> = [
  // Ayodhya (12 contacts)
  { name: 'Vikram Tiwari', city: 'ayodhya', role: 'Auto Tuner & Friend', personality: 'Energetic mechanic who knows every shortcut to Saryu Bridge.', avatarColor: '#D97706', shirtColor: '#EA580C', friendship: 72, offsetX: 35, offsetZ: 28 },
  { name: 'Priya Mishra', city: 'ayodhya', role: 'City Journalist', personality: 'Covers Ayodhya events and shares tips on hidden spots.', avatarColor: '#0284C7', shirtColor: '#0EA5E9', friendship: 65, offsetX: -40, offsetZ: 45 },
  { name: 'Rohan Shukla', city: 'ayodhya', role: 'Street Racer', personality: 'Always up for an expressway sprint in a tuned coupe.', avatarColor: '#DC2626', shirtColor: '#B91C1C', friendship: 58, offsetX: 70, offsetZ: -20 },
  { name: 'Dr. Ananya Pandey', city: 'ayodhya', role: 'Chief Trauma Surgeon', personality: 'Runs the ER wing at Ayodhya District Hospital.', avatarColor: '#10B981', shirtColor: '#F8FAFC', friendship: 60, offsetX: -125, offsetZ: -290 },
  { name: 'InspectorDevendra Singh', city: 'ayodhya', role: 'Traffic Command Officer', personality: 'Fair officer at Kotwali HQ who respects good drivers.', avatarColor: '#1E3A8A', shirtColor: '#334155', friendship: 42, offsetX: 120, offsetZ: -295 },
  { name: 'Captain Harish Dubey', city: 'ayodhya', role: 'Agni Fire Chief', personality: 'Leads rapid response tenders across Ayodhya.', avatarColor: '#B91C1C', shirtColor: '#DC2626', friendship: 55, offsetX: 245, offsetZ: -295 },
  { name: 'Meera Srivastava', city: 'ayodhya', role: 'Fashion Designer', personality: 'Curates kurtas and sherwanis at Avadh Threads Boutique.', avatarColor: '#9333EA', shirtColor: '#A855F7', friendship: 68, offsetX: -128, offsetZ: -90 },
  { name: 'Sandeep Yadav', city: 'ayodhya', role: 'Dhaba Entrepreneur', personality: 'Always welcoming drivers with masala chai and fresh news.', avatarColor: '#B45309', shirtColor: '#F59E0B', friendship: 74, offsetX: -240, offsetZ: 60 },
  { name: 'Karan Chauhan', city: 'ayodhya', role: 'Showroom Manager', personality: 'Can unlock rare imports at Avadh Motors Showroom.', avatarColor: '#334155', shirtColor: '#1E293B', friendship: 50, offsetX: 140, offsetZ: -95 },
  { name: 'Neha Tripathi', city: 'ayodhya', role: 'Boat Club Organizer', personality: 'Coordinates evening cruises near Ram Ki Paidi.', avatarColor: '#0D9488', shirtColor: '#14B8A6', friendship: 62, offsetX: -120, offsetZ: -580 },
  { name: 'Aman Bajpai', city: 'ayodhya', role: 'Real Estate Broker', personality: 'Handles apartments and luxury villas in Ayodhya.', avatarColor: '#4F46E5', shirtColor: '#6366F1', friendship: 54, offsetX: -270, offsetZ: -135 },
  { name: 'Gaurav Dixit', city: 'ayodhya', role: 'Night DJ & Musician', personality: 'Produces chilled Awadhi beats for cruising.', avatarColor: '#BE185D', shirtColor: '#DB2777', friendship: 66, offsetX: 60, offsetZ: 80 },

  // Lucknow (12 contacts)
  { name: 'Zoya Siddiqui', city: 'lucknow', role: 'Exotic Car Collector', personality: 'Owns a fleet of supercars near Hazratganj.', avatarColor: '#7C3AED', shirtColor: '#8B5CF6', friendship: 64, offsetX: 185, offsetZ: 245 },
  { name: 'Arjun Malhotra', city: 'lucknow', role: 'Gomti Architect', personality: 'Designed penthouses along the Lucknow skyline.', avatarColor: '#2563EB', shirtColor: '#3B82F6', friendship: 52, offsetX: 205, offsetZ: 120 },
  { name: 'Farhan Rizvi', city: 'lucknow', role: 'Heritage Curator', personality: 'Protects landmarks around Rumi Darwaza.', avatarColor: '#047857', shirtColor: '#059669', friendship: 49, offsetX: 0, offsetZ: -150 },
  { name: 'Tanya Kapoor', city: 'lucknow', role: 'GramAvadh Influencer', personality: 'Always scouting photo spots in Lucknow.', avatarColor: '#EC4899', shirtColor: '#F472B6', friendship: 71, offsetX: 130, offsetZ: 220 },
  { name: 'Siddharth Awasthi', city: 'lucknow', role: 'Track Racer', personality: 'Tests hypercars on the Gomti Flyover loop.', avatarColor: '#EA580C', shirtColor: '#F97316', friendship: 57, offsetX: 40, offsetZ: 180 },
  { name: 'Dr. Kavita Saxena', city: 'lucknow', role: 'Medicity Director', personality: 'Oversees ambulance dispatches across Lucknow.', avatarColor: '#059669', shirtColor: '#ECFDF5', friendship: 48, offsetX: -120, offsetZ: -15 },
  { name: 'Imran Qureshi', city: 'lucknow', role: 'Chikankari Tailor', personality: 'Master craftsman of traditional Lucknowi kurtas.', avatarColor: '#0369A1', shirtColor: '#E0F2FE', friendship: 63, offsetX: 110, offsetZ: 245 },
  { name: 'Nikhil Bhardwaj', city: 'lucknow', role: 'Performance Mechanic', personality: 'Tunes V10 engines at Gomti Performance Garage.', avatarColor: '#475569', shirtColor: '#334155', friendship: 59, offsetX: 200, offsetZ: -25 },
  { name: 'Riya Chatterjee', city: 'lucknow', role: 'Photographer', personality: 'Shoots golden hour street portraits at Eco Park.', avatarColor: '#D946EF', shirtColor: '#C026D3', friendship: 67, offsetX: -120, offsetZ: 360 },
  { name: 'Inspector Ajay Rawat', city: 'lucknow', role: 'Hazratganj Patrol Chief', personality: 'Commands interceptor squads on NH-27.', avatarColor: '#1E40AF', shirtColor: '#1E293B', friendship: 40, offsetX: 135, offsetZ: 110 },
  { name: 'Pranav Joshi', city: 'lucknow', role: 'Logistics Partner', personality: 'Coordinates midnight cargo deliveries.', avatarColor: '#CA8A04', shirtColor: '#A16207', friendship: 53, offsetX: -180, offsetZ: 110 },
  { name: 'Sana Mirza', city: 'lucknow', role: 'Café Owner', personality: 'Runs the liveliest rooftop hangout in Hazratganj.', avatarColor: '#E11D48', shirtColor: '#FB7185', friendship: 69, offsetX: 165, offsetZ: 260 },

  // Sultanpur (10 contacts)
  { name: 'Manish Verma', city: 'sultanpur', role: 'Clock Chowk Jeweler', personality: 'Knows every historical rumor in Sultanpur.', avatarColor: '#D97706', shirtColor: '#B45309', friendship: 56, offsetX: 25, offsetZ: -15 },
  { name: 'Deepak Chaturvedi', city: 'sultanpur', role: 'Fleet Dispatcher', personality: 'Manages heavy trucks along NH-330.', avatarColor: '#0F766E', shirtColor: '#115E59', friendship: 61, offsetX: -140, offsetZ: -115 },
  { name: 'Shalini Gupta', city: 'sultanpur', role: 'District Nurse', personality: 'Quick to help injured travelers at Gomti Bend.', avatarColor: '#16A34A', shirtColor: '#DCFCE7', friendship: 64, offsetX: -140, offsetZ: 85 },
  { name: 'Vivek Maurya', city: 'sultanpur', role: 'Superbike Rider', personality: 'Organizes weekend rides across Gomti Bridge.', avatarColor: '#DC2626', shirtColor: '#EF4444', friendship: 70, offsetX: 15, offsetZ: 95 },
  { name: 'Rajeshwari Devi', city: 'sultanpur', role: 'Spice Merchant', personality: 'Supplies restaurants from Sultanpur to Ayodhya.', avatarColor: '#9333EA', shirtColor: '#7E22CE', friendship: 52, offsetX: -55, offsetZ: 30 },
  { name: 'Harshvardhan Rai', city: 'sultanpur', role: 'River Villa Host', personality: 'Maintains luxury waterfront properties.', avatarColor: '#0284C7', shirtColor: '#0369A1', friendship: 47, offsetX: -275, offsetZ: -25 },
  { name: 'Ankit Sonkar', city: 'sultanpur', role: 'Auto Electrician', personality: 'Installs neon and xenon kits in Gomti Valley Garage.', avatarColor: '#4F46E5', shirtColor: '#3730A3', friendship: 58, offsetX: -155, offsetZ: -120 },
  { name: 'Pooja Jaiswal', city: 'sultanpur', role: 'Rail Station Master', personality: 'Keeps Sultanpur Junction running on schedule.', avatarColor: '#B45309', shirtColor: '#78350F', friendship: 51, offsetX: 255, offsetZ: -115 },
  { name: 'Subham Singhania', city: 'sultanpur', role: 'Firefighter Squad Lead', personality: 'Always drills with water cannons at Sector 2.', avatarColor: '#B91C1C', shirtColor: '#991B1B', friendship: 54, offsetX: 145, offsetZ: 85 },
  { name: 'Nitin Kashyap', city: 'sultanpur', role: 'Street Stunt Cyclist', personality: 'Performs wheelies near South Park.', avatarColor: '#EA580C', shirtColor: '#C2410C', friendship: 63, offsetX: -165, offsetZ: 155 },

  // Amethi (10 contacts)
  { name: 'Raghuveer Yadav', city: 'amethi', role: 'Mandi Trade Leader', personality: 'Controls grain logistics across Rajgarh Mandi.', avatarColor: '#65A30D', shirtColor: '#4D7C0F', friendship: 66, offsetX: 15, offsetZ: 20 },
  { name: 'Sunita Patel', city: 'amethi', role: 'Organic Farm Owner', personality: 'Welcomes weary drivers with fresh mangoes.', avatarColor: '#15803D', shirtColor: '#166534', friendship: 73, offsetX: 90, offsetZ: 135 },
  { name: 'Yashwant Thakur', city: 'amethi', role: 'Off-Road Guide', personality: 'Drives lifted 4x4s through rural dirt trails.', avatarColor: '#92400E', shirtColor: '#78350F', friendship: 62, offsetX: -120, offsetZ: -55 },
  { name: 'Komal Sahu', city: 'amethi', role: 'Dhaba Chef', personality: 'Bakes the best tandoori rotis on the Amethi highway.', avatarColor: '#D97706', shirtColor: '#F59E0B', friendship: 75, offsetX: 145, offsetZ: 165 },
  { name: 'Dr. Rameshwar Nath', city: 'amethi', role: 'Rural Medical Officer', personality: 'Dispatches 108 ambulances across rural sectors.', avatarColor: '#0D9488', shirtColor: '#F1F5F9', friendship: 55, offsetX: -135, offsetZ: 115 },
  { name: 'Dharmendra Lodhi', city: 'amethi', role: 'Pickup Hauler', personality: 'Hauls crates between Amethi Station and Sultanpur.', avatarColor: '#475569', shirtColor: '#334155', friendship: 50, offsetX: -260, offsetZ: -60 },
  { name: 'Brijesh Kumar', city: 'amethi', role: 'Police Constable', personality: 'Watches the southern crossroads at Amethi Thana.', avatarColor: '#1D4ED8', shirtColor: '#1E3A8A', friendship: 44, offsetX: 75, offsetZ: -45 },
  { name: 'Alka Tomar', city: 'amethi', role: 'Folk Musician', personality: 'Records soulful Awadhi melodies at dusk.', avatarColor: '#BE185D', shirtColor: '#9D174D', friendship: 68, offsetX: -50, offsetZ: 110 },
  { name: 'Satish Pal', city: 'amethi', role: 'Tractor & 4x4 Mechanic', personality: 'Fixes any busted suspension or radiator fast.', avatarColor: '#B45309', shirtColor: '#92400E', friendship: 59, offsetX: 40, offsetZ: -115 },
  { name: 'Divya Agnihotri', city: 'amethi', role: 'Volunteer Firefighter', personality: 'Guards farmlands against dry-season brushfires.', avatarColor: '#DC2626', shirtColor: '#B91C1C', friendship: 60, offsetX: -135, offsetZ: -50 },

  // Ambedkar Nagar (10 contacts)
  { name: 'Tariq Ansari', city: 'ambedkarnagar', role: 'Powerloom Industrialist', personality: 'Leads textile exports across Akbarpur.', avatarColor: '#059669', shirtColor: '#047857', friendship: 61, offsetX: -15, offsetZ: 25 },
  { name: 'Shreya Vishwakarma', city: 'ambedkarnagar', role: 'Tanda Auto Engineer', personality: 'Customizes heavy cargo trucks and off-road SUVs.', avatarColor: '#2563EB', shirtColor: '#1D4ED8', friendship: 65, offsetX: -140, offsetZ: 185 },
  { name: 'Mohit Nishad', city: 'ambedkarnagar', role: 'Saryu Boatman', personality: 'Knows quiet sandbanks north of Tanda Bridge.', avatarColor: '#0284C7', shirtColor: '#0369A1', friendship: 57, offsetX: 10, offsetZ: -380 },
  { name: 'Kirti Prajapati', city: 'ambedkarnagar', role: 'Textile Stylist', personality: 'Stocks Loom & Loom Outfitters with festive wear.', avatarColor: '#A855F7', shirtColor: '#9333EA', friendship: 64, offsetX: 125, offsetZ: 185 },
  { name: 'Devansh Gaur', city: 'ambedkarnagar', role: 'Highway Courier', personality: 'Races sports sedans between Ayodhya and Akbarpur.', avatarColor: '#EA580C', shirtColor: '#C2410C', friendship: 54, offsetX: -220, offsetZ: -80 },
  { name: 'Dr. Pallavi Verma', city: 'ambedkarnagar', role: 'Civil Hospital Medic', personality: 'Always on standby for eastern highway rescues.', avatarColor: '#10B981', shirtColor: '#F8FAFC', friendship: 52, offsetX: -120, offsetZ: -160 },
  { name: 'Saurabh Paswan', city: 'ambedkarnagar', role: 'Kotwali Sub-Inspector', personality: 'Patrols Akbarpur Textile Chowk.', avatarColor: '#1E3A8A', shirtColor: '#172554', friendship: 43, offsetX: 105, offsetZ: -10 },
  { name: 'Ritu Chaudhary', city: 'ambedkarnagar', role: 'ReelBazaar Creator', personality: 'Streams driving vlogs across Purvanchal.', avatarColor: '#E11D48', shirtColor: '#BE123C', friendship: 71, offsetX: -65, offsetZ: 110 },
  { name: 'Vikas Kanaujia', city: 'ambedkarnagar', role: 'Fire Tender Driver', personality: 'Pilots the Akbarpur Hazmat Engine.', avatarColor: '#B91C1C', shirtColor: '#7F1D1D', friendship: 56, offsetX: -125, offsetZ: -5 },
  { name: 'Omkar Tiwari', city: 'ambedkarnagar', role: 'Night Tea Vendor', personality: 'Brews ginger chai beside Akbarpur Junction.', avatarColor: '#D97706', shirtColor: '#B45309', friendship: 78, offsetX: 150, offsetZ: -150 },
];

const CITY_CENTERS: Record<ContactProfile['city'], [number, number]> = {
  ayodhya: [0, -250],
  lucknow: [-1450, -450],
  ambedkarnagar: [1450, -150],
  sultanpur: [0, 1250],
  amethi: [-1350, 1200],
};

export const INITIAL_CONTACTS: ContactProfile[] = CONTACT_SEEDS.map((seed, idx) => {
  const [cx, cz] = CITY_CENTERS[seed.city];
  const p1 = 9400 + ((idx * 17) % 900);
  const p2 = 1020 + ((idx * 137) % 8900);
  return {
    id: `contact_${String(idx + 1).padStart(2, '0')}`,
    name: seed.name.replace('InspectorDevendra', 'Inspector Devendra'),
    phone: `+91 ${p1}0-${p2}`,
    city: seed.city,
    role: seed.role,
    personality: seed.personality,
    avatarColor: seed.avatarColor,
    shirtColor: seed.shirtColor,
    friendship: seed.friendship,
    meetupX: cx + seed.offsetX,
    meetupZ: cz + seed.offsetZ,
  };
});

export const INITIAL_MESSAGES: PhoneMessage[] = [
  {
    id: 'msg_init_1',
    contactId: 'contact_01',
    sender: 'npc',
    text: 'Bhai, Avadh Motors Showroom just got 150+ new cars & superbikes in stock! Meet me near Ayodhya Chowk whenever you want to roll.',
    time: '09:15',
  },
  {
    id: 'msg_init_2',
    contactId: 'contact_02',
    sender: 'npc',
    text: 'Tip: You can walk inside District Hospital, Kotwali Police HQ, or buy an apartment in Saryu Residency to customize your interiors!',
    time: '09:42',
  },
  {
    id: 'msg_init_3',
    contactId: 'contact_13',
    sender: 'npc',
    text: 'Whenever you drive over to Lucknow, hit me up for a sunset race across the Gomti Flyover.',
    time: '10:05',
  },
  {
    id: 'msg_init_4',
    contactId: 'contact_35',
    sender: 'npc',
    text: 'Harvest crates are moving steady in Amethi today. Grab a pickup or cargo hauler if you want quick cash.',
    time: '10:30',
  },
];

export const INITIAL_SOCIAL_POSTS: SocialPost[] = [
  {
    id: 'post_1',
    authorName: 'Tanya Kapoor',
    authorRole: 'GramAvadh Influencer · Lucknow',
    city: 'Lucknow',
    caption: 'Golden hour shadows hitting Rumi Darwaza & Hazratganj! Switched to 1st-person cockpit cam on the Gomti Flyover.',
    likes: 342,
  },
  {
    id: 'post_2',
    authorName: 'Vikram Tiwari',
    authorRole: 'Auto Tuner · Ayodhya',
    city: 'Ayodhya',
    caption: 'Just saw a Garuda V10 Apex fly past Saryu Maha-Setu Bridge. Check out the 156 vehicles at Avadh Motors Showroom!',
    likes: 219,
  },
  {
    id: 'post_3',
    authorName: 'Captain Harish Dubey',
    authorRole: 'Agni Fire Chief · Ayodhya',
    city: 'Ayodhya',
    caption: 'Agni-Rakshak tenders are on high alert across all 5 cities. Watch for smoke plumes and clear the road for sirens!',
    likes: 184,
  },
  {
    id: 'post_4',
    authorName: 'Ritu Chaudhary',
    authorRole: 'ReelBazaar Creator · Ambedkar Nagar',
    city: 'Ambedkar Nagar',
    caption: 'Picked up a Saffron Silk Kurta & Royal Mojari at Avadh Threads—looking sharp before the five-city highway rally!',
    likes: 276,
  },
];

export const INITIAL_NOTIFICATIONS: PhoneNotification[] = [
  {
    id: 'notif_1',
    title: 'Avadh Bank · Welcome Bonus',
    body: '₹15,000 credited to your open-world account. Explore all 5 cities or invest in properties.',
    time: 'Just now',
  },
  {
    id: 'notif_2',
    title: 'Avadh Motors · Grand Opening',
    body: '156 vehicles across 23 categories are now available in the Showroom & Garage.',
    time: '2m ago',
  },
];

export const BROWSER_ARTICLES: BrowserArticle[] = [
  {
    id: 'art_1',
    title: 'Avadh Motors Lists 156 Vehicles Across 23 Classes',
    domain: 'avadhauto.in',
    category: 'Auto Guide',
    summary: 'From starter Vajra GT coupes to hypercars, superbikes, 4x4 monsters, UP-112 interceptors, and Agni-Rakshak fire engines.',
    details: 'Visit the Showroom or Garage menu to inspect acceleration, suspension stiffness, tire grip, paint finishes, rim styles, and repair damaged chassis back to 100%. Switch to 1st-person view inside any car to see the steering wheel and cockpit gauges!',
  },
  {
    id: 'art_2',
    title: 'Five-City Emergency Network Goes Live',
    domain: 'upemergency.gov.in',
    category: 'City News',
    summary: 'Hospitals, Kotwali Police Stations, and Fire Brigade depots are now open in Ayodhya, Lucknow, Sultanpur, Amethi & Ambedkar Nagar.',
    details: 'Enter any glowing doorway to walk inside real 3D interiors. Hospitals heal injuries back to 100%, Police Stations allow wanted bail clearance, and Fire Engines respond with water cannons whenever fires break out.',
  },
  {
    id: 'art_3',
    title: 'Real Estate & Business Investments Guide',
    domain: 'purvanchalwealth.in',
    category: 'Business',
    summary: 'Own apartments, courtyard villas, and royal mansions—or acquire dhabas, boat clubs, and freight networks for passive income.',
    details: 'Owned houses can be entered anytime and customized inside with wall colors, modern or Royal Awadhi furniture themes, and ambient lighting.',
  },
  {
    id: 'art_4',
    title: 'Purvanchal Secret Cheat Code Almanac (0001–0500)',
    domain: 'streetcodes.avadh',
    category: 'Tips & Tricks',
    summary: 'Over 500 four-digit numeric codes unlock instant vehicles, outfits, weather shifts, teleports, companions, and cash drops.',
    details: 'Open the Cheat Terminal from the HUD or Pause Menu. Try 0001 (Vajra GT), 0002 (Garuda V10), 0009 (Police Interceptor), 0221 (Sunny Sky), 0256 (+₹5,000), or 0301 (Teleport to Ayodhya Ram Mandir).',
  },
];

export const VIDEO_REELS: VideoReel[] = [
  {
    id: 'reel_1',
    title: 'Saryu Bridge 240 km/h Cockpit Run',
    creator: '@RohanShuklaRacing',
    city: 'Ayodhya',
    durationSec: 28,
    views: '142K views',
    themeColor: '#7C2D12',
    accentColor: '#F59E0B',
    caption: '1st-person dash cam in the Garuda V10 crossing Saryu Maha-Setu at sunrise.',
  },
  {
    id: 'reel_2',
    title: 'Inside Ram-Setu Royal Mansion Tour',
    creator: '@AmanRealEstate',
    city: 'Ayodhya',
    durationSec: 42,
    views: '98K views',
    themeColor: '#1E3A8A',
    accentColor: '#38BDF8',
    caption: 'Royal Awadhi furniture theme + warm chandelier preset inside our flagship estate.',
  },
  {
    id: 'reel_3',
    title: 'UP-112 Interceptor High-Speed Pursuit',
    creator: '@AvadhDashcam',
    city: 'Lucknow',
    durationSec: 35,
    views: '215K views',
    themeColor: '#0F172A',
    accentColor: '#EF4444',
    caption: 'Sirens blaring through Hazratganj arcade during a 3-star street chase.',
  },
  {
    id: 'reel_4',
    title: 'Amethi Harvest Trail in a Lifted 4x4',
    creator: '@YashwantOffroad',
    city: 'Amethi',
    durationSec: 31,
    views: '64K views',
    themeColor: '#14532D',
    accentColor: '#A3E635',
    caption: 'Testing heavy mud tires and winch bumper along the Gomti countryside.',
  },
];
