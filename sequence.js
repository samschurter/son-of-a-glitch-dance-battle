(() => {
  const advance = document.querySelector("#advance");
  const spreadsheet = document.querySelector("#spreadsheet");
  const canvas = document.querySelector("#formulas");
  const arcade = document.querySelector("#arcade");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const options = new URLSearchParams(location.search);
  const entry = options.get("scene");
  const reveal = options.get("reveal");
  let scene = 0;
  if (entry === "formulas") scene = reveal === "strong" ? 2 : 1;
  let animation;
  let elapsed = 0;
  let paintField;

  function makeFormulaField() {
    const field = canvas.getContext("2d", { alpha: false });
    const { width, height } = canvas;
    const background = "#c6c7bf";
    const textureHeight = 864;
    const examples = [
      "=ROUND(E14-D14,2)", "=SUM(D9:D22)", '=COUNTIF(G9:G22,"REVIEW")',
      '=IF(ABS(F14)>=125,"REVIEW","FILED")', "=AVERAGE(E9:E22)", "=ABS(F14)",
      "=ROUND(E24-D24,2)", "=VLOOKUP(B14,CODES!A2:B50,2,FALSE)",
      '=SUMIF(G9:G22,"FILED",E9:E22)', "=MAX(E9:E22)", "=MIN(D9:D22)",
      "=IFERROR(E14/D14,0)", "=INDEX(C9:C22,6)", "=COUNT(D9:E22)",
      "=LEFT(B14,3)", "=ISNUMBER(E14)", "=DATE(1989,6,30)", "=ROWS(E9:E22)",
    ];
    const random = (low, high) => low + Math.random() * (high - low);
    const layers = [
      { tracks: 94, size: 9, speed: 39, ink: "#555d53", strength: 0.32 },
      { tracks: 74, size: 11, speed: 77, ink: "#464f45", strength: 0.53 },
      { tracks: 48, size: 13, speed: 126, ink: "#344034", strength: 0.66 },
    ].map(({ tracks, size, speed, ink, strength }) => {
      const texture = document.createElement("canvas");
      texture.width = width;
      texture.height = textureHeight;
      const drawing = texture.getContext("2d");
      drawing.textAlign = "center";
      drawing.textBaseline = "middle";
      drawing.fillStyle = ink;

      for (let track = 0; track < tracks; track++) {
        const x = (track + random(-0.35, 1.35)) * width / tracks;
        const font = Math.round(size + random(-1, 1));
        const rows = Math.floor(textureHeight / (font + random(0.5, 4)));
        const offset = random(0, textureHeight);
        drawing.font = `bold ${font}px Consolas, monospace`;
        let row = 0;
        while (row < rows) {
          const formula = examples[Math.floor(random(0, examples.length))];
          const opacity = strength * random(0.52, 1);
          for (let index = 0; index < formula.length && row < rows; index++, row++) {
            const y = (offset + row * textureHeight / rows) % textureHeight;
            drawing.globalAlpha = opacity * (index < 3 ? 1 : 0.8);
            drawing.fillText(formula[index], x, y);
            // Keep each track seamless as its texture wraps.
            if (y < font) drawing.fillText(formula[index], x, y + textureHeight);
            if (y > textureHeight - font) drawing.fillText(formula[index], x, y - textureHeight);
          }
          row += Math.floor(random(1, 5));
        }
      }
      return { texture, speed };
    });

    // Both sides of the stencil use the same textures at opposite velocities.
    const letterRows = [
      "11111011111001110011110011111",
      "10000000100010001010001000100",
      "10000000100010001010001000100",
      "11111000100011111011110000100",
      "00001000100010001010100000100",
      "00001000100010001010010000100",
      "11111000100010001010001000100",
    ];
    const mask = new Path2D();
    const blockWidth = 21;
    const blockHeight = 36;
    const wordX = Math.round((width - letterRows[0].length * blockWidth) / 2);
    const wordY = (height - letterRows.length * blockHeight) / 2;
    for (const [y, row] of letterRows.entries()) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === "1") mask.rect(wordX + x * blockWidth, wordY + y * blockHeight, blockWidth, blockHeight);
      }
    }
    mask.rect(82, 132, 796, 16);
    mask.rect(82, 572, 796, 16);
    mask.rect(82, 148, 16, 424);
    mask.rect(862, 148, 16, 424);

    function drawStreams(seconds, direction) {
      for (const { texture, speed } of layers) {
        const offset = (direction * speed * seconds % textureHeight + textureHeight) % textureHeight;
        field.drawImage(texture, 0, offset - textureHeight);
        field.drawImage(texture, 0, offset);
      }
    }

    return (seconds, tint) => {
      field.fillStyle = background;
      field.fillRect(0, 0, width, height);
      drawStreams(seconds, 1);
      field.save();
      field.clip(mask);
      field.fillStyle = tint ?? background;
      field.fillRect(0, 0, width, height);
      drawStreams(seconds, -1);
      field.restore();
    };
  }

  function startField() {
    cancelAnimationFrame(animation);
    paintField ??= makeFormulaField();
    if (reducedMotion.matches) {
      paintField(elapsed, "#a0a89b");
      return;
    }
    const tint = reveal === "motion" ? null : scene === 1 ? "#b1b7aa" : "#a0a89b";
    const speed = scene === 1 ? 1 : 1.28;
    let previous;
    function animate(now) {
      if (previous !== undefined && now - previous < 200) {
        elapsed += (now - previous) * speed / 1000;
      }
      previous = now;
      paintField(elapsed, tint);
      animation = requestAnimationFrame(animate);
    }
    paintField(elapsed, tint);
    animation = requestAnimationFrame(animate);
  }

  function showField() {
    spreadsheet.hidden = true;
    canvas.hidden = false;
    advance.setAttribute("aria-label", scene === 1 ? "Continue the formula reveal" : "Start the dance battle");
    startField();
  }

  function showBattle(clicked) {
    cancelAnimationFrame(animation);
    const keyboardFocus = advance.matches(":focus-visible");
    advance.hidden = true;
    arcade.hidden = false;
    if (clicked) window.dispatchEvent(new Event("prop:battle"));
    if (keyboardFocus) arcade.querySelector("button").focus();
  }

  advance.addEventListener("click", () => {
    scene += 1;
    if (scene < 3) showField();
    else showBattle(true);
  });
  reducedMotion.addEventListener("change", () => {
    if (scene === 1 || scene === 2) startField();
  });
  if (entry === "battle") showBattle(false);
  if (entry === "formulas") showField();
})();
