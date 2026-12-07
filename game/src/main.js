// The Clockwork Conservatory — a point-and-click adventure.
// Wren, botanist-mechanic, must restart the Orchid Engine before dawn or the
// night-blooming moon orchid dies. Click to walk, click things to use them,
// click a satchel item then a thing to use the item on it.
import { W, H, INVENTORY_Y, ITEMS, SCENES, objectiveFor } from './data.js';
import { draw, DIALOGUE_RECT, CHOICE_Y, SLOT } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshFlags() {
  return {
    hasKey: false, hasOil: false, valveOiled: false, steam: false,
    domeUnlocked: false, hasVial: false, hasGear: false,
    gearInstalled: false, orchidWatered: false, won: false,
  };
}

const st = {
  scene: 'hall',
  flags: freshFlags(),
  inventory: [],
  selected: null,
  wren: { x: 470, y: 560, dir: 1, walking: false, phase: 0 },
  target: null,          // {x, y} walk destination
  pending: null,         // hotspot id to use on arrival
  dialogue: null,        // {who, text, chars, choices}
  queue: [],
  hoverId: null,
  hoverChoice: -1,
  hoverRestart: false,
  shotMode: false,
  objective: '',
  _restartRect: null,
};

function reset() {
  st.scene = 'hall';
  st.flags = freshFlags();
  st.inventory = [];
  st.selected = null;
  st.wren = { x: 470, y: 560, dir: 1, walking: false, phase: 0 };
  st.target = null; st.pending = null;
  st.dialogue = null; st.queue = [];
}

// ------------------------------------------------------------------ dialogue
function say(lines) {
  for (const line of lines) st.queue.push(line);
  if (!st.dialogue) nextLine();
}
function nextLine() {
  const line = st.queue.shift();
  if (!line) { st.dialogue = null; return; }
  st.dialogue = { who: line.who, text: line.text, chars: st.shotMode ? line.text.length : 0, choices: line.choices || null, onDone: line.onDone || null };
}
function advanceDialogue() {
  const d = st.dialogue;
  if (!d) return;
  if (d.chars < d.text.length) { d.chars = d.text.length; return; }
  if (d.choices) return; // must pick one
  const done = d.onDone;
  st.dialogue = null;
  if (done) done();
  nextLine();
}
const WREN = (text) => ({ who: 'Wren', text });
const OWL = (text) => ({ who: 'Professor Owl', text });

function owlTalk() {
  sfx.hoot();
  say([{
    who: 'Professor Owl',
    text: 'Hoo. Wren. The Engine has stopped, the orchid is thirsty, and dawn is coming. Ask, ask — quickly now.',
    choices: [
      { label: 'What should I do?', action: () => {
          say([OWL(`Listen well: ${objectiveFor(st.flags)}`), WREN('Right. No pressure, then.')]);
          owlChoicesAgain();
        } },
      { label: 'About the Engine…', action: () => {
          say([
            OWL('Steam, gears and moonlight, child. The boiler feeds the crank; the crank turns the Engine; the Engine keeps the orchid dreaming.'),
            WREN('And the valve is rusted shut, I suppose.'),
            OWL('Rusted, yes. Oil first, then turn. Bessie the boiler does the rest.'),
          ]);
          owlChoicesAgain();
        } },
      { label: 'About the orchid…', action: () => {
          say([
            OWL('She blooms one night a year, and only for moonwater. There is a vial in her dome — behind a locked door, naturally.'),
            WREN('Naturally. And the brass key?'),
            OWL('On the pedestal, where keys belong. Do try to keep up.'),
          ]);
          owlChoicesAgain();
        } },
      { label: 'Goodbye, Professor.', action: () => say([OWL('Hoo. Mind the ferns. They gossip.')]) },
    ],
  }]);
}
function owlChoicesAgain() {
  // Re-open the topic list after an answer, without repeating the greeting.
  st.queue.push({
    who: 'Professor Owl', text: 'Anything else, before the sun ruins everything?',
    choices: [
      { label: 'What should I do?', action: () => { say([OWL(objectiveFor(st.flags))]); owlChoicesAgain(); } },
      { label: 'That’s all.', action: () => say([OWL('Then go, go. Tick tock.')]) },
    ],
  });
}

// ------------------------------------------------------------------ inventory
function give(id) {
  if (!st.inventory.includes(id)) st.inventory.push(id);
}
function takeAway(id) {
  st.inventory = st.inventory.filter((i) => i !== id);
  if (st.selected === id) st.selected = null;
}

// ------------------------------------------------------------------ scenes
function enterScene(scene, x, y, dir) {
  st.scene = scene;
  st.wren.x = x; st.wren.y = y; st.wren.dir = dir;
  st.wren.walking = false;
  st.target = null; st.pending = null;
  sfx.click();
}

// ------------------------------------------------------------------ interactions
function interact(id) {
  const f = st.flags;
  const isExit = id.startsWith('to');
  const used = isExit ? null : st.selected;
  if (!isExit) st.selected = null;

  // Item-on-thing combinations that are not the contextual default.
  const combo = used ? `${used}:${id}` : null;
  const knownCombos = ['key:domeDoor', 'oil:valve', 'vial:orchid', 'gear:crank'];
  if (used && !knownCombos.includes(combo) && !['owl'].includes(id)) {
    sfx.deny();
    say([WREN(`The ${ITEMS[used].name.toLowerCase()} won't help with that. ${ITEMS[used].blurb}`)]);
    return;
  }

  switch (id) {
    case 'toBoiler': enterScene('boiler', 1060, 560, -1); break;
    case 'toHall': enterScene('hall', 215, 560, 1); break;
    case 'toHallDome': enterScene('hall', 960, 560, -1); break;

    case 'owl': owlTalk(); break;

    case 'pedestal':
      if (!f.hasKey) {
        f.hasKey = true; give('key'); sfx.pickup();
        say([WREN('The brass key, still warm from the lamps. One locked door, coming up.')]);
      } else say([WREN('Just a cushion now, holding the shape of a key.')]);
      break;

    case 'engine':
      if (f.steam) say([WREN('Gears turning, gauges happy. The Engine is breathing again.')]);
      else say([
        WREN('The great Orchid Engine. Cold pipes, still gears, and a steam gauge sitting on zero.'),
        OWL('No steam, no turning. No turning, no blooming. Hoo.'),
      ]);
      break;

    case 'domeDoor':
      if (f.domeUnlocked) { enterScene('dome', 215, 560, 1); break; }
      if (f.hasKey) {
        f.domeUnlocked = true; sfx.unlock();
        enterScene('dome', 215, 560, 1);
        say([WREN('The key turns like it was oiled yesterday. Moonlight, orchid, and — there, the vial stand.')]);
      } else {
        sfx.deny();
        say([
          WREN('Locked. Through the glass I can see her — pale, drooping, waiting for moonwater.'),
          OWL('Key. Pedestal. Honestly, Wren.'),
        ]);
      }
      break;

    case 'boilerBody':
      if (f.steam) say([WREN('Bessie is roaring happily. The whole conservatory hums with her.')]);
      else say([WREN('Bessie the boiler. Coals banked, pressure gone. She needs her valve opened before she can sing.')]);
      break;

    case 'valve':
      if (f.steam) { say([WREN('Steam hisses through, steady as a kettle about to whistle.')]); break; }
      if (!f.valveOiled) {
        if (f.hasOil) {
          f.valveOiled = true; sfx.valve();
          say([
            WREN('Oil on the threads, oil on the spindle… there. She moves.'),
            WREN('Now turn, Bessie. Turn.'),
          ]);
        } else {
          sfx.deny();
          say([WREN('Rusted solid. It needs machine oil before it will budge — there should be a can on the supply shelf.')]);
        }
      } else {
        f.steam = true; sfx.valve(); sfx.steam();
        say([
          WREN('It turns! Steam, glorious steam —'),
          { who: 'Narrator', text: 'Somewhere behind you, something brass clatters loose in the gear crate.' },
          WREN('That sounded useful. A gear, maybe, for the engine crank.'),
        ]);
      }
      break;

    case 'oilShelf':
      if (!f.hasOil) {
        f.hasOil = true; give('oil'); sfx.pickup();
        say([WREN('Machine oil, scented faintly of cloves. The valve won’t know what hit it.')]);
      } else say([WREN('Jars of seeds, a coiled hose, and three kinds of string. Gardener’s treasure.')]);
      break;

    case 'crate':
      if (f.hasGear) say([WREN('Empty now, apart from one very smug spider.')]);
      else if (f.steam) {
        f.hasGear = true; give('gear'); sfx.pickup();
        say([WREN('A brass gear, shaken loose by the steam. Twelve teeth — exactly what the engine crank is missing.')]);
      } else say([WREN('A crate of spare gears, all wedged tight. Nothing here will move while the pipes are cold.')]);
      break;

    case 'vialStand':
      if (!f.hasVial && !f.orchidWatered) {
        f.hasVial = true; give('vial'); sfx.pickup();
        say([WREN('Moonwater. It glows like it remembers the sky. Careful now, Wren.')]);
      } else say([WREN('The stand is empty. Its whole job was that one vial.')]);
      break;

    case 'orchid':
      if (f.orchidWatered) say([WREN('She’s opening. Silver, pink, impossible. Worth every rusted valve.')]);
      else if (f.hasVial) {
        f.orchidWatered = true; takeAway('vial'); sfx.chime();
        say([
          WREN('There you are. Drink deep — the moon sent this.'),
          { who: 'Narrator', text: 'The orchid shivers. Colour floods back into her petals, and the whole dome smells of rain and honey.' },
          WREN('Now the crank. Gear, steam, and one good wind.'),
        ]);
      } else say([
        WREN('The moon orchid. One night a year she blooms, and only if she’s watered with moonwater before dawn.'),
        WREN('Hold on, beautiful. I’m working on it.'),
      ]);
      break;

    case 'crank':
      if (f.won) { say([WREN('Turning, turning, turning. Just as it should.')]); break; }
      if (!f.gearInstalled) {
        if (f.hasGear) {
          f.gearInstalled = true; takeAway('gear'); sfx.unlock();
          say([WREN('The gear seats with a satisfying clunk. Now — is she watered, is there steam…?')]);
        } else {
          sfx.deny();
          say([WREN('The crank is missing its gear. Twelve teeth, brass. There must be a spare somewhere near the boiler.')]);
        }
      } else if (!f.orchidWatered) {
        say([WREN('Not yet. Wind the Engine before she’s watered and she’ll bloom thirsty — or not at all. Moonwater first.')]);
      } else if (!f.steam) {
        say([WREN('The crank turns, but there’s no steam behind it. The boiler valve first.')]);
      } else {
        f.won = true; sfx.chime(); sfx.steam();
        say([
          WREN('One wind… two… come on, old girl —'),
          { who: 'Narrator', text: 'The Orchid Engine wakes with a chord of brass and steam. Above you, the moon orchid opens all at once, and the glass dome fills with silver light.' },
          OWL('Hoo! She blooms! Wren, you impossible, punctual child — she blooms!'),
          WREN('Before dawn, Professor. Told you. Now — tea.'),
        ]);
      }
      break;

    default:
      say([WREN('Hmm. Nothing to do with that.')]);
  }
}

// ------------------------------------------------------------------ input
function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}
function hotspotAt(x, y) {
  const list = SCENES[st.scene].hotspots;
  for (let i = list.length - 1; i >= 0; i--) {
    const hs = list[i];
    if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) return hs;
  }
  return null;
}
function choiceAt(x, y) {
  const d = st.dialogue;
  if (!d || !d.choices || d.chars < d.text.length) return -1;
  if (y < CHOICE_Y || y > CHOICE_Y + 42) return -1;
  return d.choices.findIndex((c) => c._x !== undefined && x >= c._x && x <= c._x + c._w);
}
function slotAt(x, y) {
  if (y < SLOT.y || y > SLOT.y + SLOT.h) return -1;
  for (let i = 0; i < 5; i++) {
    const sx = SLOT.x + i * (SLOT.w + SLOT.gap);
    if (x >= sx && x <= sx + SLOT.w) return i;
  }
  return -1;
}

canvas.addEventListener('mousemove', (ev) => {
  const { x, y } = toGameCoords(ev);
  const hs = y < INVENTORY_Y ? hotspotAt(x, y) : null;
  st.hoverId = hs ? hs.id : null;
  st.hoverChoice = choiceAt(x, y);
  const r = st._restartRect;
  st.hoverRestart = !!(st.flags.won && !st.dialogue && r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  canvas.style.cursor = (hs || st.hoverChoice >= 0 || st.hoverRestart || slotAt(x, y) >= 0) ? 'pointer' : 'default';
});

canvas.addEventListener('click', (ev) => {
  const { x, y } = toGameCoords(ev);
  // Win panel restart.
  if (st.flags.won && !st.dialogue && st._restartRect) {
    const r = st._restartRect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { restart(); return; }
  }
  // Dialogue choices first, then any click advances dialogue.
  const ci = choiceAt(x, y);
  if (ci >= 0) {
    const choice = st.dialogue.choices[ci];
    st.dialogue = null;
    sfx.click();
    choice.action();
    if (!st.dialogue) nextLine();
    return;
  }
  if (st.dialogue) { advanceDialogue(); return; }
  // Inventory slots.
  const si = slotAt(x, y);
  if (si >= 0) {
    const id = st.inventory[si];
    if (id) {
      // Select silently (the satchel strip shows "Using: …") so the very
      // next click can land on the thing to use it on.
      st.selected = st.selected === id ? null : id;
      sfx.click();
    }
    return;
  }
  if (y >= INVENTORY_Y) return;
  const hs = hotspotAt(x, y);
  if (hs) {
    // Walk to the hotspot, then interact on arrival (instant if already close).
    if (Math.abs(st.wren.x - hs.walkX) < 26 && Math.abs(st.wren.y - hs.walkY) < 26) {
      st.wren.dir = hs.x + hs.w / 2 >= st.wren.x ? 1 : -1;
      interact(hs.id);
    } else {
      st.target = { x: hs.walkX, y: hs.walkY };
      st.pending = hs.id;
    }
    return;
  }
  // Plain ground: walk there.
  st.target = {
    x: Math.max(60, Math.min(W - 60, x)),
    y: Math.max(498, Math.min(588, y)),
  };
  st.pending = null;
});

const keys = new Set();
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  keys.add(k);
  if (k === 'm') { const m = sfx.toggleMute(); if (!m) sfx.click(); }
  if (k === 'escape') st.selected = null;
  if (k === 'r' && st.flags.won && !st.dialogue) restart();
  if (k === ' ' || k === 'enter') { if (st.dialogue) advanceDialogue(); ev.preventDefault(); }
  if (k === 'e' && !st.dialogue) {
    // Interact with the nearest hotspot.
    let best = null, bestD = Infinity;
    for (const hs of SCENES[st.scene].hotspots) {
      const d = Math.hypot(hs.walkX - st.wren.x, hs.walkY - st.wren.y);
      if (d < bestD) { bestD = d; best = hs; }
    }
    if (best) {
      if (bestD < 40) interact(best.id);
      else { st.target = { x: best.walkX, y: best.walkY }; st.pending = best.id; }
    }
  }
});
window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));

function restart() {
  reset();
  intro();
}
function intro() {
  say([
    { who: 'Narrator', text: 'Midnight in the Clockwork Conservatory. The great Orchid Engine has stopped — and the moon orchid blooms tonight, or never.' },
    WREN('Right, Wren. Steam, moonwater, one good crank. Before dawn. How hard can it be?'),
    OWL('Hoo. Famous last words. Talk to me if you get stuck, child.'),
  ]);
}

// ------------------------------------------------------------------ shot modes
// Deterministic states for screenshots: ?shot=1..4
function applyShot(n) {
  st.shotMode = true;
  const f = st.flags;
  if (n === 1) {
    st.scene = 'hall';
    f.hasKey = true; f.hasOil = true;
    st.inventory = ['key', 'oil'];
    st.wren = { x: 478, y: 560, dir: 1, walking: false, phase: 0 };
    say([OWL('Key in your satchel, oil in your satchel. Now the rusted valve in the Boiler Nook, before dawn ruins everything.')]);
  } else if (n === 2) {
    st.scene = 'boiler';
    f.hasKey = true; f.hasOil = true; f.valveOiled = true; f.steam = true;
    st.inventory = ['key', 'oil'];
    st.wren = { x: 548, y: 560, dir: 1, walking: false, phase: 0 };
    say([WREN('Steam! And look — the pressure shook a brass gear loose in the crate. The crank will want that.')]);
  } else if (n === 3) {
    st.scene = 'dome';
    f.hasKey = true; f.hasOil = true; f.valveOiled = true; f.steam = true;
    f.domeUnlocked = true; f.hasVial = true; f.hasGear = true;
    st.inventory = ['vial', 'gear'];
    st.wren = { x: 612, y: 560, dir: 1, walking: false, phase: 0 };
    say([WREN('Moonwater, gathered under a full moon. Hold on, beautiful — nearly there.')]);
  } else if (n === 4) {
    st.scene = 'dome';
    f.hasKey = true; f.hasOil = true; f.valveOiled = true; f.steam = true;
    f.domeUnlocked = true; f.hasGear = true; f.gearInstalled = true;
    f.orchidWatered = true; f.won = true;
    st.inventory = ['key', 'gear'];
    st.wren = { x: 972, y: 560, dir: -1, walking: false, phase: 0 };
    say([OWL('Hoo! She blooms! Steam, moonwater and one good crank — before dawn, Wren. Before dawn!')]);
  }
  if (st.dialogue) st.dialogue.chars = st.dialogue.text.length;
}

// ------------------------------------------------------------------ main loop
let last = performance.now();
let stepAcc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  // Typewriter.
  if (st.dialogue && st.dialogue.chars < st.dialogue.text.length) {
    st.dialogue.chars = Math.min(st.dialogue.text.length, st.dialogue.chars + dt * 58);
  }

  // Keyboard walking.
  let kx = 0;
  if (keys.has('arrowleft') || keys.has('a')) kx -= 1;
  if (keys.has('arrowright') || keys.has('d')) kx += 1;
  if (kx !== 0 && !st.dialogue) {
    st.target = null; st.pending = null;
    st.wren.x = Math.max(56, Math.min(W - 56, st.wren.x + kx * 255 * dt));
    st.wren.dir = kx;
    st.wren.walking = true;
    st.wren.phase += dt * 11;
  } else if (st.target) {
    const dx = st.target.x - st.wren.x;
    const dy = st.target.y - st.wren.y;
    const dist = Math.hypot(dx, dy);
    const step = 275 * dt;
    if (dist <= step + 2) {
      st.wren.x = st.target.x; st.wren.y = st.target.y;
      st.wren.walking = false;
      st.target = null;
      if (st.pending) {
        const id = st.pending; st.pending = null;
        const hs = SCENES[st.scene].hotspots.find((h) => h.id === id);
        if (hs) st.wren.dir = hs.x + hs.w / 2 >= st.wren.x ? 1 : -1;
        interact(id);
      }
    } else {
      st.wren.x += (dx / dist) * step;
      st.wren.y += (dy / dist) * step;
      if (Math.abs(dx) > 4) st.wren.dir = dx > 0 ? 1 : -1;
      st.wren.walking = true;
      st.wren.phase += dt * 11;
      stepAcc += dt;
      if (stepAcc > 0.34) { stepAcc = 0; sfx.step(); }
    }
  } else {
    st.wren.walking = false;
  }

  st.objective = objectiveFor(st.flags);
  draw(ctx, st, t);
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot && ['1', '2', '3', '4'].includes(shot)) applyShot(Number(shot));
else intro();
requestAnimationFrame(frame);
