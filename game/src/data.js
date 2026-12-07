// Shared data: items, scenes, and hotspot geometry for
// The Clockwork Conservatory. Coordinates are in the 1280x800 canvas space.
// The painted scene occupies y 0..708; the inventory strip is y 708..800.

export const W = 1280;
export const H = 800;
export const INVENTORY_Y = 708;

export const ITEMS = {
  key:  { name: 'Brass Key',      blurb: 'Heavy, warm, and cut like a tiny fern frond.' },
  oil:  { name: 'Oil Can',        blurb: 'Machine oil, scented faintly of cloves.' },
  vial: { name: 'Moonwater Vial', blurb: 'Water that has only ever seen moonlight.' },
  gear: { name: 'Brass Gear',     blurb: 'Twelve teeth, one chipped, still true.' },
};

// Each hotspot: clickable rect, the point Wren walks to before interacting,
// and where its floating label is anchored.
export const SCENES = {
  hall: {
    title: 'Conservatory Hall',
    hotspots: [
      { id: 'toBoiler', label: '← Boiler Nook',    x: 34,   y: 250, w: 150, h: 330, walkX: 170,  walkY: 560, labelX: 110,  labelY: 238 },
      { id: 'owl',      label: 'Clockwork Owl',    x: 262,  y: 252, w: 150, h: 210, walkX: 345,  walkY: 560, labelX: 337,  labelY: 230 },
      { id: 'pedestal', label: 'Brass Key',        x: 528,  y: 420, w: 130, h: 165, walkX: 592,  walkY: 560, labelX: 593,  labelY: 408 },
      { id: 'engine',   label: 'Orchid Engine',    x: 700,  y: 210, w: 240, h: 330, walkX: 820,  walkY: 560, labelX: 820,  labelY: 198 },
      { id: 'domeDoor', label: 'Orchid Dome Door', x: 1006, y: 222, w: 196, h: 365, walkX: 1088, walkY: 560, labelX: 1104, labelY: 210 },
    ],
  },
  boiler: {
    title: 'Boiler Nook',
    hotspots: [
      { id: 'boilerBody', label: 'Old Boiler',     x: 150,  y: 215, w: 360, h: 375, walkX: 360,  walkY: 560, labelX: 330,  labelY: 203 },
      { id: 'valve',      label: 'Rusted Valve',   x: 566,  y: 348, w: 160, h: 185, walkX: 648,  walkY: 560, labelX: 646,  labelY: 336 },
      { id: 'oilShelf',   label: 'Oil Can',        x: 762,  y: 300, w: 140, h: 150, walkX: 832,  walkY: 560, labelX: 832,  labelY: 262 },
      { id: 'crate',      label: 'Gear Crate',     x: 898,  y: 452, w: 170, h: 140, walkX: 972,  walkY: 560, labelX: 983,  labelY: 440 },
      { id: 'toHall',     label: 'Hall →',         x: 1108, y: 250, w: 140, h: 330, walkX: 1118, walkY: 560, labelX: 1178, labelY: 238 },
    ],
  },
  dome: {
    title: 'Orchid Dome',
    hotspots: [
      { id: 'toHallDome', label: '← Hall',          x: 34,   y: 250, w: 140, h: 330, walkX: 185,  walkY: 560, labelX: 104,  labelY: 238 },
      { id: 'vialStand',  label: 'Moonwater Vial',  x: 300,  y: 392, w: 125, h: 195, walkX: 362,  walkY: 560, labelX: 362,  labelY: 380 },
      { id: 'orchid',     label: 'Moon Orchid',     x: 560,  y: 150, w: 380, h: 440, walkX: 712,  walkY: 560, labelX: 750,  labelY: 138 },
      { id: 'crank',      label: 'Engine Crank',    x: 1010, y: 340, w: 185, h: 250, walkX: 1062, walkY: 560, labelX: 1102, labelY: 328 },
    ],
  },
};

// Label text changes as the story moves; render + hover both ask here.
export function hotspotLabel(id, flags) {
  switch (id) {
    case 'pedestal': return flags.hasKey ? 'Empty Pedestal' : 'Brass Key';
    case 'oilShelf': return flags.hasOil ? 'Supply Shelf' : 'Oil Can';
    case 'valve':
      if (flags.steam) return 'Steam Valve';
      return flags.valveOiled ? 'Oiled Valve' : 'Rusted Valve';
    case 'crate':
      if (flags.hasGear) return 'Empty Crate';
      return flags.steam ? 'Brass Gear' : 'Gear Crate';
    case 'vialStand': return flags.hasVial || flags.orchidWatered ? 'Vial Stand' : 'Moonwater Vial';
    case 'domeDoor': return flags.domeUnlocked ? 'Orchid Dome →' : 'Locked Dome Door';
    case 'orchid': return flags.orchidWatered ? 'Blooming Moon Orchid' : 'Moon Orchid';
    case 'crank': return flags.gearInstalled ? 'Engine Crank' : 'Crank (gear missing)';
    default: return null; // fall back to the static label
  }
}

export function objectiveFor(flags) {
  if (flags.won) return 'The orchid blooms. Dawn can wait its turn.';
  if (flags.orchidWatered && flags.gearInstalled) return 'Wind the engine crank and wake the Orchid Engine.';
  if (flags.orchidWatered) return 'The orchid has drunk. Now fit the gear and wind the crank.';
  if (flags.hasVial) return 'Water the moon orchid with the moonwater.';
  if (flags.domeUnlocked) return 'Take the moonwater vial in the Orchid Dome.';
  if (flags.hasKey && flags.steam) return 'Unlock the Orchid Dome door with the brass key.';
  if (flags.steam) return 'Steam is back. Find the brass key and the loose gear.';
  if (flags.valveOiled) return 'Turn the oiled valve to restore steam.';
  if (flags.hasOil) return 'Oil the rusted valve in the Boiler Nook.';
  if (flags.hasKey) return 'Find oil for the rusted valve — try the Boiler Nook.';
  return 'The Orchid Engine has stopped. Talk to the owl; find the brass key.';
}
