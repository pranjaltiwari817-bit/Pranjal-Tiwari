import { CheatCategory, CheatCodeDef } from './types';
import { VEHICLE_CATALOG } from './vehicleCatalog';
import { CLOTHING_CATALOG, LANDMARKS, MISSIONS, PROPERTIES, VEHICLE_PAINTS } from './worldData';
import { INITIAL_CONTACTS } from './socialData';

function padCode(num: number): string {
  return String(num).padStart(4, '0');
}

function buildCheatCodes(): CheatCodeDef[] {
  const codes: CheatCodeDef[] = [];
  let cursor = 1;

  const pushCode = (
    category: CheatCategory,
    title: string,
    description: string,
    actionType: string,
    payload?: string | number
  ) => {
    if (cursor > 500) return;
    codes.push({
      code: padCode(cursor),
      category,
      title,
      description,
      actionType,
      payload,
    });
    cursor++;
  };

  // 1..156: Every single one of the 156 vehicles in VEHICLE_CATALOG!
  // 0001..0010 match the exact 10 hero archetypes requested:
  // 0001 Sports, 0002 Supercar, 0003 Luxury, 0004 SUV, 0005 Bike,
  // 0006 Superbike, 0007 Monster 4x4, 0008 Ambulance, 0009 Police, 0010 Fire Engine
  for (const veh of VEHICLE_CATALOG) {
    let cat: CheatCategory = 'Vehicle Spawn';
    if (veh.category === 'Sports Cars' || veh.category === 'Supercars' || veh.category === 'Hypercars' || veh.category === 'Racing Cars') {
      cat = 'Sports & Supercars';
    } else if (
      veh.category === 'Motorcycles' ||
      veh.category === 'Superbikes' ||
      veh.category === 'Cruisers' ||
      veh.category === 'Adventure Bikes' ||
      veh.category === 'Dirt Bikes' ||
      veh.category === 'Scooters'
    ) {
      cat = 'Bikes & Superbikes';
    } else if (
      veh.isEmergency ||
      veh.category === 'Trucks' ||
      veh.category === 'Buses' ||
      veh.category === 'Off-Road Vehicles'
    ) {
      cat = 'Emergency & Heavy';
    }

    pushCode(
      cat,
      `Spawn ${veh.name}`,
      `Spawns ${veh.name} (${veh.category}) directly ahead of you.`,
      'spawn_vehicle',
      veh.id
    );
  }

  // 157..220 (64 codes): Character & Clothing Customization
  for (const item of CLOTHING_CATALOG) {
    pushCode(
      'Character & Clothing',
      `Equip ${item.name}`,
      `Unlocks and equips ${item.name} (${item.styleTag}).`,
      'equip_clothing',
      item.id
    );
  }

  const hairOptions: Array<[string, string]> = [
    ['fade', 'Skin Fade Cut'],
    ['pompadour', 'Royal Pompadour'],
    ['sidepart', 'Classic Side-Part'],
    ['buzz', 'Tactical Buzz Cut'],
  ];
  for (const [id, label] of hairOptions) {
    pushCode('Character & Clothing', `Hairstyle: ${label}`, `Applies ${label} immediately.`, 'set_hair', id);
  }

  const beardOptions: Array<[string, string]> = [
    ['clean', 'Clean Shaven'],
    ['stubble', 'Designer Stubble'],
    ['beard', 'Full Sovereign Beard'],
  ];
  for (const [id, label] of beardOptions) {
    pushCode('Character & Clothing', `Beard: ${label}`, `Sets facial hair style to ${label}.`, 'set_beard', id);
  }

  const skinOptions: Array<[string, string]> = [
    ['#E4B490', 'Fair Warm Tone'],
    ['#D8A27C', 'Light Wheatish Tone'],
    ['#C88D67', 'Classic Awadhi Bronze'],
    ['#B57B56', 'Rich Caramel Tone'],
    ['#8F5B3C', 'Deep Earth Tone'],
  ];
  for (const [hex, label] of skinOptions) {
    pushCode('Character & Clothing', `Skin Tone: ${label}`, `Updates character complexion.`, 'set_skin', hex);
  }

  const presetCharOptions: Array<[string, string]> = [
    ['raghav', 'Play as Raghav Singh'],
    ['aarav', 'Play as Aarav Verma'],
    ['kabir', 'Play as Kabir Khan'],
  ];
  for (const [id, label] of presetCharOptions) {
    pushCode('Character & Clothing', label, `Switches character build & face to ${label}.`, 'set_preset', id);
  }

  const outfitBundles: Array<[string, string, string]> = [
    ['royal_festive', 'Royal Festive Sherwani Look', 'Equips Royal Gold Sherwani, Silk Pajama, Gold Mojari & Saffron Pagdi.'],
    ['street_gangster', 'Midnight Gangster Leather Look', 'Equips Midnight Leather Bomber, Onyx Jeans, Stealth Trainers & Aviators.'],
    ['saffron_kurta_look', 'Ayodhya Heritage Kurta Look', 'Equips Ayodhya Silk Kurta, Traditional Dhoti & Mojari.'],
    ['track_athlete', 'Hazratganj Street Racer Look', 'Equips Track Jacket, Cargo Trousers, Trainers & Sport Shades.'],
    ['nawab_exec', 'Nawab Executive Look', 'Equips Bandhgala Jacket, Charcoal Trousers, Loafers & Gold Watch.'],
    ['ivory_chikankari', 'Lucknowi Chikankari Look', 'Equips Ivory Chikankari Kurta, Silk Pajama & Wayfarers.'],
    ['casual_commuter', 'Ayodhya Clean Casual Look', 'Equips Crisp Linen Shirt, Indigo Jeans & Court Sneakers.'],
    ['emergency_crew', 'Tactical Responder Look', 'Equips Emerald Casual Shirt, Cargo Trousers, Boots & Digital Watch.'],
    ['desert_offroad', 'Bikapur Trail Explorer Look', 'Equips Saffron Polo, Sandstone Cargo, Chelsea Boots & Fedora.'],
    ['night_vip', 'Gomti Crest VIP Look', 'Equips Midnight Leather, Charcoal Trousers, Loafers & Gold Watch.'],
    ['random_drip', 'Surprise Streetwear Mix', 'Randomizes an unlocked clothing combination immediately.'],
    ['clear_accessories', 'Remove Hat, Shades & Watch', 'Strips headwear, sunglasses, and wrist accessories.'],
    ['hair_jet_black', 'Jet Black Hair Dye', 'Sets hair color to Jet Black.'],
    ['hair_silver_fox', 'Silver Chrome Hair Dye', 'Sets hair color to Silver Mist.'],
    ['hair_chestnut', 'Chestnut Brown Hair Dye', 'Sets hair color to Chestnut Brown.'],
  ];
  for (const [id, title, desc] of outfitBundles) {
    if (cursor > 220) break;
    pushCode('Character & Clothing', title, desc, 'outfit_bundle', id);
  }
  while (cursor <= 220) {
    const hairColors = ['#1B1817', '#3B281E', '#6B4423', '#94A3B8', '#B45309'];
    const c = hairColors[cursor % hairColors.length];
    pushCode('Character & Clothing', `Studio Hair Tint #${cursor - 200}`, 'Applies studio hair dye.', 'set_hair_color', c);
  }

  // 221..255 (35 codes): Weather & Time of Day
  pushCode('Weather & Time', 'Clear Sunshine Weather', 'Clears clouds, fog, and rain immediately.', 'set_weather', 'clear');
  pushCode('Weather & Time', 'Overcast Cloudy Weather', 'Brings dramatic monsoon clouds over Purvanchal.', 'set_weather', 'cloudy');
  pushCode('Weather & Time', 'Morning River Mist / Fog', 'Activates dense riverside fog across cities.', 'set_weather', 'fog');
  pushCode('Weather & Time', 'Monsoon Rainstorm', 'Starts dynamic rainfall with darkened clouds and wet reflections.', 'set_weather', 'rain');
  pushCode('Weather & Time', 'Toggle Auto Day/Night Cycle', 'Pauses or resumes automatic passage of time.', 'toggle_autocycle', 'toggle');
  pushCode('Weather & Time', 'Golden Dawn (06:00)', 'Sets sun to crisp Ayodhya sunrise.', 'set_time', 6);
  pushCode('Weather & Time', 'Mid-Morning (09:00)', 'Bright morning daylight.', 'set_time', 9);
  pushCode('Weather & Time', 'High Noon (12:00)', 'Overhead bright sun.', 'set_time', 12);
  pushCode('Weather & Time', 'Warm Afternoon (15:30)', 'Golden afternoon street lighting.', 'set_time', 15.5);
  pushCode('Weather & Time', 'Crimson Sunset (18:15)', 'Dramatic orange sunset over Saryu River.', 'set_time', 18.25);
  pushCode('Weather & Time', 'Blue Twilight (19:15)', 'Dusk lights turning on across the five cities.', 'set_time', 19.25);
  pushCode('Weather & Time', 'Midnight Cruise (00:00)', 'Full night lights, headlamps, and city glow.', 'set_time', 0);
  pushCode('Weather & Time', 'Late Night (02:30)', 'Quiet streets after midnight.', 'set_time', 2.5);
  for (let h = 1; h <= 22 && cursor <= 255; h++) {
    pushCode(
      'Weather & Time',
      `Set Clock to ${String(h).padStart(2, '0')}:00`,
      `Jumps world clock directly to ${String(h).padStart(2, '0')}:00 hours.`,
      'set_time',
      h
    );
  }

  // 256..300 (45 codes): Money, Respect, Health, Wanted & Status
  const cashAmounts = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
  for (const amt of cashAmounts) {
    pushCode(
      'Money & Status',
      `Cash Drop +₹${amt.toLocaleString('en-IN')}`,
      `Credits ₹${amt.toLocaleString('en-IN')} instantly to your account.`,
      'add_cash',
      amt
    );
  }
  const repAmounts = [100, 250, 500, 1000, 2500, 5000];
  for (const rep of repAmounts) {
    pushCode(
      'Money & Status',
      `Street Respect +${rep}`,
      `Boosts your Purvanchal street reputation by ${rep}.`,
      'add_respect',
      rep
    );
  }
  pushCode('Money & Status', 'Full Medical Recovery (100 HP)', 'Restores player health to 100%.', 'heal_full', 100);
  pushCode('Money & Status', 'Full Stamina Refill', 'Restores sprinting stamina bar to 100%.', 'refill_stamina', 100);
  pushCode('Money & Status', 'Clear Police Wanted Level', 'Drops wanted stars down to 0 and calls off pursuit.', 'set_wanted', 0);
  for (let stars = 1; stars <= 5; stars++) {
    pushCode(
      'Money & Status',
      `Set ${stars}-Star Wanted Pursuit`,
      `Triggers ${stars}-star UP-112 police pursuit immediately.`,
      'set_wanted',
      stars
    );
  }
  pushCode('Money & Status', 'Unlock All Clothing Items', 'Grants ownership of all shirts, kurtas, sherwanis & accessories.', 'unlock_all_clothing', 1);
  pushCode('Money & Status', 'Collect Instant Business Payout', 'Collects ₹7,500 emergency dividend from city operations.', 'add_cash', 7500);
  pushCode('Money & Status', 'Unlock All 156 Showroom Vehicles', 'Adds every vehicle model in the catalog to your personal garage.', 'unlock_all_vehicles', 1);
  pushCode('Money & Status', 'Boost All Friendships +25', 'Increases friendship levels with every contact in your phone.', 'boost_friendship', 25);
  pushCode('Money & Status', 'Super Health & Armor Boost', 'Restores 100 HP, 100 stamina, and clears wanted stars.', 'god_recovery', 1);
  while (cursor <= 300) {
    const bonus = (cursor - 270) * 1500;
    pushCode(
      'Money & Status',
      `Syndicate Bonus +₹${bonus.toLocaleString('en-IN')}`,
      `Credits a syndicate cash bonus of ₹${bonus.toLocaleString('en-IN')}.`,
      'add_cash',
      bonus
    );
  }

  // 301..360 (60 codes): Teleports across landmarks, cities, bridges & properties
  for (const lm of LANDMARKS) {
    if (cursor > 360) break;
    pushCode(
      'Map & Travel',
      `Fast Travel: ${lm.name}`,
      `Teleports you right outside ${lm.name} (${lm.city.toUpperCase()}).`,
      'teleport',
      `${lm.x},${lm.z},${lm.name}`
    );
  }
  for (const prop of PROPERTIES) {
    if (cursor > 360) break;
    pushCode(
      'Map & Travel',
      `Teleport to ${prop.name}`,
      `Fast travels directly to ${prop.name}.`,
      'teleport',
      `${prop.x},${prop.z + 18},${prop.name}`
    );
  }
  const extraTeleports: Array<[string, number, number]> = [
    ['Saryu Maha-Setu Bridge Center', 0, -760],
    ['Gomti Central Bridge Center', 0, 740],
    ['Purvanchal Interchange Flyover', 0, 240],
    ['Lucknow Gomti Flyover Crest', -1440, -250],
    ['Saryu East Tanda Bridge', 1450, -760],
    ['Gomti West Countryside Bridge', -1400, 740],
    ['Ayodhya Central Chowk', 0, -250],
    ['Lucknow Hazratganj Avenue', -1450, -320],
    ['Sultanpur Clock Chowk', 0, 1250],
    ['Amethi Rajgarh Crossroads', -1350, 1200],
    ['Akbarpur Highway Entry', 1450, -150],
    ['Saryu Ghat Waterfront', -140, -640],
    ['Gomti Riverbank South', 60, 920],
    ['West Rural Mango Groves', -880, 150],
    ['East Highway Toll Approach', 880, -250],
  ];
  for (const [label, tx, tz] of extraTeleports) {
    if (cursor > 360) break;
    pushCode('Map & Travel', `Fast Travel: ${label}`, `Teleports immediately to ${label}.`, 'teleport', `${tx},${tz},${label}`);
  }

  // 361..410 (50 codes): Vehicle Upgrades, Paints & Handling
  pushCode('Vehicle Upgrades', 'Repair Active Vehicle 100%', 'Restores vehicle chassis health to 100% instantly.', 'vehicle_util', 'repair');
  pushCode('Vehicle Upgrades', 'Max Stage-3 Engine Tune', 'Upgrades active vehicle to Stage 3 performance.', 'vehicle_util', 'stage3');
  pushCode('Vehicle Upgrades', 'Flip & Stabilize Vehicle', 'Rights an overturned or stuck vehicle upright.', 'vehicle_util', 'flip');
  pushCode('Vehicle Upgrades', 'Nitro Highway Launch Boost', 'Applies an instant forward speed surge in your vehicle.', 'vehicle_util', 'boost');
  pushCode('Vehicle Upgrades', 'Toggle Emergency Sirens', 'Activates or silences emergency roof lightbar and sirens.', 'vehicle_util', 'siren');
  pushCode('Vehicle Upgrades', 'Toggle Bright Headlamps', 'Switches headlights on or off.', 'vehicle_util', 'headlights');
  pushCode('Vehicle Upgrades', 'Switch 1st / 3rd Person Camera', 'Toggles between cockpit interior cam and chase cam.', 'vehicle_util', 'toggle_cam');
  pushCode('Vehicle Upgrades', 'Gold Alloy Rims', 'Installs Sovereign Gold rims on active ride.', 'vehicle_rims', 'gold');
  pushCode('Vehicle Upgrades', 'Matte Black Stealth Rims', 'Installs Matte Black performance wheels.', 'vehicle_rims', 'matte_black');
  pushCode('Vehicle Upgrades', 'Mirror Chrome Rims', 'Installs classic Mirror Chrome alloy rims.', 'vehicle_rims', 'chrome');
  pushCode('Vehicle Upgrades', 'Xenon Ice Blue Headlights', 'Upgrades headlamp tint to Xenon Ice Blue.', 'vehicle_lights', 'xenon');
  pushCode('Vehicle Upgrades', 'Amber Rally Headlights', 'Upgrades headlamp tint to Amber Fog-Cutter.', 'vehicle_lights', 'amber');
  pushCode('Vehicle Upgrades', 'Warm Halogen Headlights', 'Sets headlamp tint to Classic Warm.', 'vehicle_lights', 'warm');

  for (const paint of VEHICLE_PAINTS) {
    if (cursor > 410) break;
    pushCode('Vehicle Upgrades', `Paint: ${paint.name}`, `Resprays your current vehicle in ${paint.name}.`, 'vehicle_paint', paint.hex);
  }
  const bonusPaints = [
    ['Neon Cyan', '#06B6D4'],
    ['Royal Violet', '#7C3AED'],
    ['Racing Lime', '#84CC16'],
    ['Sunset Orange', '#F97316'],
    ['Midnight Navy', '#0F172A'],
    ['Rose Gold', '#FB7185'],
    ['Desert Sand', '#D6B88C'],
    ['Bronze Metallic', '#92400E'],
    ['Arctic Silver', '#E2E8F0'],
    ['Copper Blaze', '#C2410C'],
    ['Deep Teal', '#0F766E'],
    ['Titanium Grey', '#64748B'],
    ['Electric Indigo', '#4F46E5'],
    ['Burgundy Wine', '#881337'],
    ['Military Olive', '#3F6212'],
    ['Saffron Flag', '#EA580C'],
    ['Cobalt Storm', '#1D4ED8'],
    ['Champagne Mist', '#FDE68A'],
    ['Graphite Matte', '#27272A'],
    ['Mint Glacier', '#34D399'],
    ['Crimson Velvet', '#991B1B'],
    ['Solar Yellow', '#EAB308'],
    ['Charcoal Slate', '#334155'],
    ['Sky Cerulean', '#38BDF8'],
    ['Onyx Jet', '#09090B'],
    ['Coral Flare', '#F43F5E'],
    ['Forest Pine', '#14532D'],
    ['Cobalt Chrome', '#2563EB'],
    ['Royal Amber', '#D97706'],
  ];
  for (const [name, hex] of bonusPaints) {
    if (cursor > 410) break;
    pushCode('Vehicle Upgrades', `Paint: ${name}`, `Resprays your active vehicle in ${name}.`, 'vehicle_paint', hex);
  }

  // 411..460 (50 codes): World Events, Emergency Dispatch & Named Friend Summons
  pushCode('World & Companions', 'Trigger Nearby Fire Incident', 'Ignites a live fire emergency nearby for Fire Brigade action.', 'trigger_fire', 1);
  pushCode('World & Companions', 'Dispatch 108 Ambulance Rescue', 'Summons an Ambulance crew with sirens to your position.', 'dispatch_ambulance', 1);
  pushCode('World & Companions', 'Dispatch Fire Brigade Engine', 'Summons an Agni-Rakshak fire tender and crew.', 'dispatch_fire', 1);
  pushCode('World & Companions', 'Extinguish Active World Fires', 'Clears active blazes and awards rescue respect.', 'extinguish_fires', 1);
  pushCode('World & Companions', 'Dismiss Active Companion', 'Sends your current friend companion back home.', 'dismiss_companion', 1);

  for (let i = 0; i < INITIAL_CONTACTS.length && cursor <= 460; i++) {
    const c = INITIAL_CONTACTS[i];
    pushCode(
      'World & Companions',
      `Summon Friend: ${c.name}`,
      `Calls ${c.name} (${c.role}) to spawn right beside you as an active companion.`,
      'summon_companion',
      c.id
    );
  }

  // 461..500 (40 codes): Missions, Gameplay Buffs, Music & World Controls
  for (const m of MISSIONS) {
    if (cursor > 500) break;
    pushCode(
      'Missions & Gameplay',
      `Start Mission: ${m.title}`,
      `Immediately launches "${m.title}" (${m.city.toUpperCase()}).`,
      'start_mission',
      m.id
    );
  }

  pushCode('Missions & Gameplay', 'Toggle Super Jump Boost', 'Multiplies on-foot jump height for rooftop exploration.', 'toggle_buff', 'super_jump');
  pushCode('Missions & Gameplay', 'Toggle Hyper Sprint Mode', 'Doubles sprinting speed on foot across cities.', 'toggle_buff', 'super_sprint');
  pushCode('Missions & Gameplay', 'Toggle Infinite Stamina', 'Never run out of breath while sprinting or jumping.', 'toggle_buff', 'infinite_stamina');
  pushCode('Missions & Gameplay', 'Toggle Traffic Density', 'Clears or restores AI highway and city traffic.', 'toggle_buff', 'traffic');
  pushCode('Missions & Gameplay', 'Music: Ayodhya Dawn Synth', 'Plays ambient Ayodhya morning chill track.', 'set_music', 1);
  pushCode('Missions & Gameplay', 'Music: Lucknow Lo-Fi Drive', 'Plays smooth urban night drive music.', 'set_music', 2);
  pushCode('Missions & Gameplay', 'Music: Saryu Evening Vibe', 'Plays melodic riverside ambient score.', 'set_music', 3);
  pushCode('Missions & Gameplay', 'Music: Highway Pulse', 'Plays energetic open-world highway beat.', 'set_music', 4);
  pushCode('Missions & Gameplay', 'Silence Radio Music', 'Stops ambient music playback.', 'set_music', 0);
  pushCode('Missions & Gameplay', 'Emergency Reset to Ayodhya Chowk', 'Moves player safely back to central Ayodhya.', 'reset_player', 1);
  pushCode('Missions & Gameplay', 'Instant Exit Current Interior', 'Steps back outside if stuck in a building.', 'exit_interior', 1);

  const remainingContactsOffset = 45;
  let extraContactIdx = remainingContactsOffset;
  while (cursor <= 500) {
    if (extraContactIdx < INITIAL_CONTACTS.length) {
      const c = INITIAL_CONTACTS[extraContactIdx++];
      pushCode(
        'World & Companions',
        `Summon Friend: ${c.name}`,
        `Calls ${c.name} (${c.role}) to join you immediately.`,
        'summon_companion',
        c.id
      );
    } else {
      const idx = cursor - 460;
      const veh = VEHICLE_CATALOG[(idx * 7) % VEHICLE_CATALOG.length];
      pushCode(
        'Missions & Gameplay',
        `Bonus Ride Drop: ${veh.name}`,
        `Spawns ${veh.name} beside your position.`,
        'spawn_vehicle',
        veh.id
      );
    }
  }

  return codes;
}

export const CHEAT_CODES: CheatCodeDef[] = buildCheatCodes();

export const CHEAT_CODE_MAP: Map<string, CheatCodeDef> = new Map(
  CHEAT_CODES.map((c) => [c.code, c])
);

export const CHEAT_CATEGORIES: CheatCategory[] = Array.from(
  new Set(CHEAT_CODES.map((c) => c.category))
);
