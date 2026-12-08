const canvas = document.querySelector("#stage");
const arcade = document.querySelector("#arcade");
const screen = canvas.getContext("2d", { alpha: false });
const buttons = [...document.querySelectorAll("button[data-cue]")];
const statusLabel = document.querySelector("#status");
const scoreLabel = document.querySelector("#scores");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const { width, height } = canvas;
screen.imageSmoothingEnabled = false;

// Each character is seven rows of five bits, one base-32 digit per row.
const font = {
  A: "ehhvhhh", B: "uhhuhhu", C: "fgggggf",
  D: "uhhhhhu", E: "vgguggv", F: "vgguggg", G: "fggnhhf",
  H: "hhhvhhh", I: "e44444e", J: "7222iic", K: "hikokih", L: "ggggggv",
  M: "hrlhhhh", N: "hpljhhh", O: "ehhhhhe", P: "uhhuggg", Q: "ehhhlie",
  R: "uhhukih", S: "fgge11u", T: "v444444", U: "hhhhhhe",
  V: "hhhhha4", W: "hhhhlrh", X: "hha4ahh", Y: "hha4444", Z: "v1248gv",
  0: "ehjlphe", 1: "4c4444e", 2: "eh1248v", 3: "u11211u", 4: "26aiv22",
  5: "vggu11u", 6: "e8guhhe", 7: "v124888", 8: "ehhehhe", 9: "ehhf12c",
};

const palette = {
  white: "#ffffff",
  blue: "#659cff",
  orange: "#ff9c35",
  platform: "#555555",
  rim: "#aaaaaa",
  grid: "#414141",
  black: "#000000",
};
const modes = {
  groove: { label: "Battle running", beat: 390, tempo: 1, hitRate: 0.76 },
  glitch: { label: "Glitch combo", beat: 230, tempo: 1.4, hitRate: 0.67 },
};
const lanes = [
  { label: "LR", symbols: ["left", "right"] },
  { label: "UD", symbols: ["up", "down"] },
  { label: "CLAP", symbols: ["clap"] },
];
const controls = [
  { name: "groove", label: "1 START" },
  { name: "glitch", label: "2 GLITCH" },
  { name: "idle", label: "ESC RESET" },
];
const players = [
  { name: "wolf", color: "blue", center: 91, rail: 4 },
  { name: "fox", color: "orange", center: 229, rail: 250 },
].map((player, index) => ({
  ...player,
  phase: index,
  score: 0,
  nextSpawn: 0,
  poses: [1, 2].map((pose) => loadImage(`./assets/sprites/${player.name}-dance-${pose}.png`)),
  lanes: lanes.map((lane, column) => ({
    ...lane,
    x: player.rail + 11 + column * 22,
    flashUntil: 0,
    missUntil: 0,
    lastSpawn: -Infinity,
  })),
}));
const cueImages = Object.fromEntries(["blue", "orange", "gray"].map((color) => [
  color, Object.fromEntries(lanes.flatMap(({ symbols }) => symbols.map((symbol) => [
    symbol, loadImage(`./assets/cues/${color}/${symbol}.png`),
  ]))),
]));

const shortcuts = { "1": "groove", "2": "glitch", Escape: "idle" };
const laneTop = 72;
const hitLine = 99;
const laneBottom = 213;
const imageSize = 20;
const travelTime = 3600;
let modeName = "idle";
let mode = null;
let elapsed = 0;
let notes = [];
let frameId = 0;
let previousTime = null;
let autoStart = true;

function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}

function sprite(image, x, y, size) {
  if (image.naturalWidth) screen.drawImage(image, x, y, size, size);
}

function line(x, y, endX, endY, color) {
  // Bresenham keeps diagonal beams one hard-edged pixel wide.
  const dx = Math.abs(endX - x);
  const dy = -Math.abs(endY - y);
  const stepX = x < endX ? 1 : -1;
  const stepY = y < endY ? 1 : -1;
  let error = dx + dy;
  screen.fillStyle = color;
  while (true) {
    screen.fillRect(x, y, 1, 1);
    if (x === endX && y === endY) break;
    const doubled = error * 2;
    if (doubled >= dy) {
      error += dy;
      x += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      y += stepY;
    }
  }
}

function ellipse(x, y, radiusX, radiusY, color) {
  screen.fillStyle = color;
  for (let row = -radiusY; row <= radiusY; row += 1) {
    const halfWidth = Math.floor(radiusX * Math.sqrt(1 - (row / radiusY) ** 2));
    screen.fillRect(x - halfWidth, y + row, 2 * halfWidth + 1, 1);
  }
}

function text(value, x, y, color, { scale = 1, align = "left", gap = 1 } = {}) {
  const textWidth = (value.length * (5 + gap) - gap) * scale;
  if (align === "center") x -= Math.floor(textWidth / 2);
  if (align === "right") x -= textWidth;
  screen.fillStyle = color;
  for (const character of value) {
    const glyph = font[character];
    if (glyph) {
      for (let row = 0; row < 7; row += 1) {
        const bits = parseInt(glyph[row], 32);
        for (let col = 0; col < 5; col += 1) {
          if (bits & (16 >> col)) screen.fillRect(x + col * scale, y + row * scale, scale, scale);
        }
      }
    }
    x += (5 + gap) * scale;
  }
}

function drawPlayer(player) {
  const accent = palette[player.color];
  for (const lane of player.lanes) {
    line(lane.x - 11, laneTop, lane.x - 11, laneBottom, palette.grid);
    line(lane.x - 10, hitLine, lane.x + 10, hitLine, accent);
    text(lane.label, lane.x, 63, accent, { align: "center" });
  }
  line(player.rail + 66, laneTop, player.rail + 66, laneBottom, palette.grid);
  line(player.center - 4, 67, player.center - 31, 188, palette.white);
  line(player.center + 4, 67, player.center + 31, 188, palette.white);
  line(player.center - 4, 67, player.center + 4, 67, palette.white);
  ellipse(player.center, 193, 33, 6, palette.rim);
  ellipse(player.center, 193, 32, 5, palette.platform);
  const pose = mode ? (Math.floor(elapsed / mode.beat) + player.phase) % 2 : 0;
  sprite(player.poses[pose], player.center - 32, 132, 64);
}

function paint() {
  screen.fillStyle = palette.black;
  screen.fillRect(0, 0, width, height);
  text("SON OF A GLITCH", 160, 6, palette.white, { scale: 2, align: "center" });
  text("DANCE BATTLE", 160, 25, palette.white, { scale: 2, align: "center" });
  for (const player of players) {
    const number = String(player.score).padStart(6, "0");
    const side = player.phase ? { x: 311, align: "right" } : { x: 8, align: "left" };
    text(`P${player.phase + 1} ${player.name.toUpperCase()} ${number}`, side.x, 47, palette[player.color], side);
  }
  line(4, 57, 316, 57, palette.rim);
  for (const player of players) drawPlayer(player);

  screen.save();
  screen.beginPath();
  screen.rect(0, laneTop, width, laneBottom - laneTop + 1);
  screen.clip();
  for (const note of notes) {
    const color = note.hit ? "gray" : note.player.color;
    sprite(cueImages[color][note.symbol], note.lane.x - imageSize / 2, note.y - imageSize / 2, imageSize);
  }
  screen.restore();

  for (const player of players) {
    for (const lane of player.lanes) {
      if (elapsed < lane.flashUntil) {
        line(lane.x - 10, hitLine, lane.x + 10, hitLine, palette.white);
      }
      if (elapsed < lane.missUntil) {
        screen.fillStyle = palette.black;
        screen.fillRect(lane.x - 10, hitLine - 13, 21, 9);
        text("MISS", lane.x, hitLine - 12, palette.white, { align: "center", gap: 0 });
      }
    }
  }
  if (!mode) text("PRESS 1", 160, 121, palette.white, { align: "center" });

  controls.forEach(({ name, label }, index) => {
    const x = 18 + 97 * index;
    const color = modeName === name && mode ? palette.white : palette.rim;
    line(x, 222, x + 90, 222, color);
    line(x, 236, x + 90, 236, color);
    line(x, 222, x, 236, color);
    line(x + 90, 222, x + 90, 236, color);
    text(label, x + 45, 226, color, { align: "center" });
  });
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function spawn(player, time, lane) {
  if (!lane) return;
  lane.lastSpawn = time;
  notes.push({
    player,
    lane,
    time,
    symbol: lane.symbols[Math.floor(Math.random() * lane.symbols.length)],
    willHit: Math.random() < mode.hitRate,
    hit: false,
    y: laneBottom + imageSize / 2,
  });
}

function updateScores() {
  const [wolf, fox] = players;
  scoreLabel.textContent = `Wolf score ${wolf.score}. Fox score ${fox.score}.`;
}

function updateNotes() {
  for (const player of players) {
    if (elapsed < player.nextSpawn) continue;
    const available = player.lanes.filter((lane) => elapsed - lane.lastSpawn > 400 / mode.tempo);
    spawn(player, elapsed, available[Math.floor(Math.random() * available.length)]);
    player.nextSpawn = elapsed + randomBetween(275, 710) / mode.tempo;
  }

  notes = notes.filter((note) => {
    const distance = laneBottom - laneTop + imageSize;
    note.y = Math.round(laneBottom + imageSize / 2 - (elapsed - note.time) * distance * mode.tempo / travelTime);
    if (note.y < laneTop - imageSize / 2) {
      if (!note.hit) note.lane.missUntil = elapsed + 530;
      return false;
    }
    if (note.willHit && !note.hit && note.y <= hitLine) {
      note.hit = true;
      note.player.score = (note.player.score + 100) % 1000000;
      if (!reducedMotion.matches) note.lane.flashUntil = elapsed + 125;
      updateScores();
    }
    return true;
  });
}

function animate(now) {
  if (previousTime !== null && now - previousTime < 1000 / 30) {
    frameId = requestAnimationFrame(animate);
    return;
  }
  // A backgrounded tab resumes the take without fast-forwarding the cues.
  if (previousTime !== null && now - previousTime < 250) elapsed += now - previousTime;
  previousTime = now;
  updateNotes();
  paint();
  frameId = requestAnimationFrame(animate);
}

function playCue(name) {
  autoStart = false;
  cancelAnimationFrame(frameId);
  modeName = name;
  mode = modes[name] ?? null;
  previousTime = null;
  elapsed = 0;
  notes = [];

  for (const player of players) {
    player.score = 0;
    player.nextSpawn = 210 + player.phase * 175;
    for (const lane of player.lanes) {
      lane.lastSpawn = -Infinity;
      lane.missUntil = 0;
      lane.flashUntil = 0;
      if (mode) spawn(player, -randomBetween(650, 2450) / mode.tempo, lane);
    }
  }

  for (const button of buttons) {
    if (button.dataset.cue !== "idle") {
      button.setAttribute("aria-pressed", String(button.dataset.cue === name));
    }
  }
  statusLabel.textContent = mode?.label ?? "Ready";
  updateScores();
  if (mode) updateNotes();
  paint();
  if (mode) frameId = requestAnimationFrame(animate);
}

function resizeScreen() {
  const scale = Math.max(1, Math.floor(Math.min(innerWidth / width, innerHeight / height)));
  arcade.parentElement.style.setProperty("--screen-width", `${width * scale}px`);
}

buttons.forEach((button) => button.addEventListener("click", () => playCue(button.dataset.cue)));
window.addEventListener("keydown", (event) => {
  if (arcade.hidden || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  const cue = shortcuts[event.key];
  if (cue) playCue(cue);
});
window.addEventListener("prop:battle", () => playCue("groove"));
window.addEventListener("resize", resizeScreen);
resizeScreen();
paint();

const images = [
  ...players.flatMap(({ poses }) => poses),
  ...Object.values(cueImages).flatMap(Object.values),
];
Promise.allSettled(images.map((image) => image.decode())).then(() => {
  if (autoStart && !arcade.hidden && !reducedMotion.matches) playCue("groove");
  else paint();
});
