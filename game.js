const stage = document.querySelector("#stage");
const cueStatus = document.querySelector("#status");
const fighters = [...document.querySelectorAll(".fighter")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const cues = {
  groove: {
    label: "Battle started",
    duration: 780,
    iterations: 4,
    frames: [
      { transform: "translate(0, 0) rotate(0)" },
      { transform: "translate(-15%, -20%) rotate(-15deg)" },
      { transform: "translate(12%, 5%) rotate(12deg)" },
      { transform: "translate(0, 0) rotate(0)" },
    ],
  },
  glitch: {
    label: "Glitch combo",
    duration: 440,
    iterations: 5,
    frames: [
      { transform: "translateX(0) skewX(0)", easing: "steps(1, end)" },
      { transform: "translateX(23%) skewX(-18deg) scaleY(.78)", easing: "steps(1, end)" },
      { transform: "translateX(-25%) skewX(16deg) scaleY(1.12)", easing: "steps(1, end)" },
      { transform: "translateX(0) skewX(0)" },
    ],
  },
};

const shortcuts = { "1": "groove", "2": "glitch", Escape: "idle" };
let activeAnimations = [];
let resetTimer;

function playCue(name) {
  clearTimeout(resetTimer);
  activeAnimations.forEach((animation) => animation.cancel());
  activeAnimations = [];
  stage.dataset.cue = name;

  const cue = cues[name];
  cueStatus.textContent = cue ? cue.label : "Ready";
  if (!cue) return;

  const { duration, iterations, frames } = cue;
  if (!reducedMotion.matches) {
    activeAnimations = fighters.map((fighter, index) => fighter.animate(frames, {
      duration,
      iterations,
      direction: index === 0 ? "normal" : "reverse",
      easing: name === "glitch" ? "linear" : "ease-in-out",
    }));
  }
  resetTimer = setTimeout(() => playCue("idle"), duration * iterations);
}

document.querySelectorAll("button[data-cue]").forEach((button) => {
  button.addEventListener("click", () => playCue(button.dataset.cue));
});

window.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  const cue = shortcuts[event.key];
  if (cue) playCue(cue);
});
