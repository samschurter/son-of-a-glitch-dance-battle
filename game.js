const stage = document.querySelector("#stage");
const statusLabel = document.querySelector("#status");
const buttons = [...document.querySelectorAll("button[data-cue]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const laneSymbols = {
  horizontal: ["left", "right"],
  vertical: ["up", "down"],
  special: ["clap"],
};

const modes = {
  groove: { label: "Battle running", beat: 390, tempo: 1, hitRate: 0.76 },
  glitch: { label: "Glitch combo", beat: 230, tempo: 1.4, hitRate: 0.67 },
};

const players = [...document.querySelectorAll("[data-player]")].map((element, index) => {
  const dancer = element.querySelector(".dancer");
  const poses = [dancer.getAttribute("src"), dancer.getAttribute("src").replace("-1.png", "-2.png")];
  return {
    color: element.dataset.player,
    dancer,
    poses,
    pose: 0,
    phase: index,
    lanes: [...element.querySelectorAll("[data-lane]")].map((lane) => {
      const flash = document.createElement("div");
      flash.className = "hit-flash";
      lane.append(flash);
      return {
        element: lane,
        symbols: laneSymbols[lane.dataset.lane],
        feedback: lane.querySelector("b"),
        feedbackUntil: 0,
        flash,
        flashAnimation: null,
        lastSpawn: -Infinity,
      };
    }),
    nextSpawn: 0,
  };
});

function cuePath(color, symbol) {
  return `./assets/cues/${color}/${symbol}.png`;
}

const assets = [
  ...players.flatMap(({ poses }) => poses),
  ...["blue", "orange", "gray"].flatMap((color) =>
    Object.values(laneSymbols).flat().map((symbol) => cuePath(color, symbol))),
];
const preloadedImages = assets.map((path) => {
  const image = new Image();
  image.src = path;
  return image;
});

const hitProgress = 0.25;
const travelTime = 3600;
const topMargin = 0.11;
const bottomMargin = 0.11;
const shortcuts = { "1": "groove", "2": "glitch", Escape: "idle" };
let stageHeight = stage.clientHeight;
let notes = [];
let frameId = 0;
let runStart = null;
let mode = null;
let lastFrame = null;
let autoStart = true;

new ResizeObserver(() => {
  stageHeight = stage.clientHeight;
}).observe(stage);

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function spawn(player, elapsed, lane, age = 0) {
  if (!lane) return;

  lane.lastSpawn = elapsed;
  const symbol = lane.symbols[Math.floor(Math.random() * lane.symbols.length)];
  const image = document.createElement("img");
  image.className = "note";
  image.src = cuePath(player.color, symbol);
  image.alt = "";
  lane.element.append(image);
  notes.push({
    image,
    lane,
    symbol,
    time: elapsed - age,
    willHit: Math.random() < mode.hitRate,
    hit: false,
  });
}

function flashHit(lane) {
  if (reducedMotion.matches) return;
  lane.flashAnimation?.cancel();
  lane.flashAnimation = lane.flash.animate([{ opacity: 0.95 }, { opacity: 0 }], 220);
}

function render(elapsed) {
  for (const player of players) {
    const pose = Math.floor(elapsed / mode.beat + player.phase) % player.poses.length;
    if (pose !== player.pose) {
      player.dancer.src = player.poses[pose];
      player.pose = pose;
    }

    if (elapsed >= player.nextSpawn) {
      const available = player.lanes.filter((lane) => elapsed - lane.lastSpawn > 400 / mode.tempo);
      spawn(player, elapsed, available[Math.floor(Math.random() * available.length)]);
      player.nextSpawn = elapsed + randomBetween(275, 710) / mode.tempo;
    }

    for (const lane of player.lanes) {
      if (lane.feedbackUntil && elapsed >= lane.feedbackUntil) {
        lane.feedback.textContent = "";
        lane.feedbackUntil = 0;
      }
    }
  }

  notes = notes.filter((note) => {
    const progress = 1 + bottomMargin - (elapsed - note.time) * mode.tempo / travelTime;
    if (progress < -topMargin) {
      if (!note.hit) {
        note.lane.feedback.textContent = "Miss";
        note.lane.feedbackUntil = elapsed + 530;
      }
      note.image.remove();
      return false;
    }
    if (!note.hit && note.willHit && progress <= hitProgress) {
      note.hit = true;
      note.image.src = cuePath("gray", note.symbol);
      flashHit(note.lane);
    }
    note.image.style.setProperty("--position", `${progress * stageHeight}px`);
    return true;
  });
}

function animate(now) {
  // Keep the prop's timeline continuous after a tab is backgrounded.
  if (runStart === null) runStart = now;
  if (lastFrame !== null && now - lastFrame > 250) runStart += now - lastFrame;
  lastFrame = now;
  render(now - runStart);
  frameId = requestAnimationFrame(animate);
}

function playCue(name) {
  autoStart = false;
  cancelAnimationFrame(frameId);
  for (const note of notes) note.image.remove();
  notes = [];
  runStart = null;
  lastFrame = null;
  mode = modes[name] ?? null;
  for (const [index, player] of players.entries()) {
    player.pose = 0;
    player.dancer.src = player.poses[0];
    player.nextSpawn = 210 + index * 175;
    for (const lane of player.lanes) {
      lane.flashAnimation?.cancel();
      lane.feedback.textContent = "";
      lane.feedbackUntil = 0;
      lane.lastSpawn = -Infinity;
    }

    if (mode) {
      // Start with a few cues already on screen so a new take reads immediately.
      for (const lane of player.lanes) {
        const age = randomBetween(700, 2650) / mode.tempo;
        spawn(player, -age, lane);
      }
    }
  }

  buttons.forEach((button) => {
    if (button.dataset.cue !== "idle") {
      button.setAttribute("aria-pressed", String(button.dataset.cue === name));
    }
  });
  statusLabel.textContent = mode?.label ?? "Ready";
  if (mode) {
    render(0);
    frameId = requestAnimationFrame(animate);
  }
}

buttons.forEach((button) => button.addEventListener("click", () => playCue(button.dataset.cue)));
window.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  const cue = shortcuts[event.key];
  if (cue) playCue(cue);
});

Promise.allSettled(preloadedImages.map((image) => image.decode())).then(() => {
  if (autoStart && !reducedMotion.matches) playCue("groove");
});
