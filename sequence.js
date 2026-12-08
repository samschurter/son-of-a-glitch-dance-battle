(() => {
  const advance = document.querySelector("#advance");
  const spreadsheet = document.querySelector("#spreadsheet");
  const canvas = document.querySelector("#formulas");
  const arcade = document.querySelector("#arcade");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const entry = new URLSearchParams(location.search).get("scene");
  let scene = entry === "formulas" ? 1 : 0;
  let timer;
  let frame = 0;
  let paintField;

  function makeFormulaField() {
    const field = canvas.getContext("2d", { alpha: false });
    const cellWidth = 10;
    const cellHeight = 12;
    const columns = canvas.width / cellWidth;
    const rows = canvas.height / cellHeight;
    const background = "#c6c7bf";
    const inks = ["#565b54", "#62675f", "#72766d", "#81857c"];
    const examples = [
      "=ROUND(E14-D14,2)", "=SUM(D9:D22)", '=COUNTIF(G9:G22,"REVIEW")',
      '=IF(ABS(F14)>=125,"REVIEW","FILED")', "=AVERAGE(E9:E22)", "=ABS(F14)",
      "=ROUND(E24-D24,2)", "=VLOOKUP(B14,CODES!A2:B50,2,FALSE)",
      '=SUMIF(G9:G22,"FILED",E9:E22)', "=MAX(E9:E22)", "=MIN(D9:D22)",
      "=IFERROR(E14/D14,0)", "=INDEX(C9:C22,6)", "=COUNT(D9:E22)",
      "=LEFT(B14,3)", "=ISNUMBER(E14)", "=DATE(1989,6,30)", "=ROWS(E9:E22)",
    ];
    const alphabet = [...new Set(examples.join(""))].filter((char) => char !== " ");
    const glyphRows = new Map(alphabet.map((char, index) => [char, index + 1]));
    const atlas = document.createElement("canvas");
    atlas.width = cellWidth * inks.length;
    atlas.height = cellHeight * (alphabet.length + 1);
    const glyphs = atlas.getContext("2d");
    glyphs.font = "bold 10px Consolas, monospace";
    glyphs.textAlign = "center";
    glyphs.textBaseline = "middle";
    for (const [char, row] of glyphRows) {
      inks.forEach((ink, index) => {
        glyphs.fillStyle = ink;
        glyphs.fillText(char, index * cellWidth + cellWidth / 2, row * cellHeight + cellHeight / 2);
      });
    }

    const tapeLength = 512;
    const tapes = Array.from({ length: columns }, () => {
      let tape = "";
      while (tape.length < tapeLength + 50) {
        tape += examples[Math.floor(Math.random() * examples.length)] + "    ";
      }
      const offset = Math.floor(Math.random() * 50);
      return Uint16Array.from(tape.slice(offset, offset + tapeLength), (char) => {
        const row = glyphRows.get(char);
        return row ? row * inks.length + Math.floor(Math.random() * inks.length) : 0;
      });
    });

    // The stencil changes only which way each cell reads the same tape.
    // Whole-glyph cells keep the edge from showing as clipped letters in a still.
    const letterRows = [
      "11111011111001110011110011111",
      "10000000100010001010001000100",
      "10000000100010001010001000100",
      "11111000100011111011110000100",
      "00001000100010001010100000100",
      "00001000100010001010010000100",
      "11111000100010001010001000100",
    ];
    const wordWidth = letterRows[0].length * 2;
    const wordHeight = letterRows.length * 3;
    const wordX = Math.floor((columns - wordWidth) / 2);
    const wordY = Math.floor((rows - wordHeight) / 2);
    const left = 8;
    const right = columns - left - 1;
    const top = 11;
    const bottom = rows - top - 1;
    const mask = Array.from({ length: columns }, (_, x) => Uint8Array.from({ length: rows }, (_, y) => {
      const inset = Math.min(x - left, right - x, y - top, bottom - y);
      const nearCorner = Math.min(x - left, right - x) + Math.min(y - top, bottom - y);
      if (inset >= 0 && inset < 2 && nearCorner >= 2) return 1;
      const letterX = Math.floor((x - wordX) / 2);
      const letterY = Math.floor((y - wordY) / 3);
      return Number(letterRows[letterY]?.[letterX] === "1");
    }));

    return (step, still) => {
      field.fillStyle = background;
      field.fillRect(0, 0, canvas.width, canvas.height);
      for (let x = 0; x < columns; x++) {
        const tape = tapes[x];
        for (let y = 0; y < rows; y++) {
          const inside = mask[x][y];
          const tile = tape[(y + (inside ? step : -step) + tapeLength) % tapeLength];
          const px = x * cellWidth;
          const py = y * cellHeight;
          if (still && inside) {
            field.fillStyle = "#a9ada2";
            field.fillRect(px, py, cellWidth, cellHeight);
          }
          if (!tile) continue;
          const sourceX = (tile % inks.length) * cellWidth;
          const sourceY = Math.floor(tile / inks.length) * cellHeight;
          field.drawImage(atlas, sourceX, sourceY, cellWidth, cellHeight, px, py, cellWidth, cellHeight);
        }
      }
    };
  }

  function startField() {
    clearInterval(timer);
    paintField ??= makeFormulaField();
    paintField(frame, reducedMotion.matches);
    if (!reducedMotion.matches) {
      timer = setInterval(() => {
        frame = (frame + 1) % 512;
        paintField(frame, false);
      }, scene === 1 ? 100 : 72);
    }
  }

  function showField() {
    spreadsheet.hidden = true;
    canvas.hidden = false;
    advance.setAttribute("aria-label", scene === 1 ? "Continue the formula reveal" : "Start the dance battle");
    startField();
  }

  function showBattle(clicked) {
    clearInterval(timer);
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
