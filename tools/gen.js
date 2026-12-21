"use strict";
const { solve, grade, shuffle } = require("./core.js");
const [mode, seconds, out] = [process.argv[2], +process.argv[3], process.argv[4]];
const fs = require("fs");
const end = Date.now() + seconds * 1000;
const res = []; let tries = 0;
while (Date.now() < end) {
  tries++;
  const sol = solve(new Array(81).fill(0), 1, true).solution;
  const p = sol.slice();
  if (mode === "easy" || mode === "medium") {
    const target = mode === "easy" ? 38 : 30;
    let clues = 81;
    for (const i of shuffle([...Array(81).keys()])) {
      if (clues <= target) break;
      const v = p[i]; p[i] = 0;
      if (solve(p, 2).count !== 1 || !grade(p, sol, 1).solved) p[i] = v; else clues--;
    }
    if (clues > target + 1) continue;
    res.push({ p: p.join(""), lv: 1, clues });
  } else {
    for (const i of shuffle([...Array(81).keys()])) { const v = p[i]; p[i] = 0; if (solve(p, 2).count !== 1) p[i] = v; }
    const g = grade(p, sol);
    if (g.bug) { console.error("BUG", g.bug, p.join("")); continue; }
    res.push({ p: p.join(""), lv: g.solved ? g.level : 6, hs: g.hardSteps || 0, clues: p.filter(Boolean).length, used: g.used });
  }
}
fs.writeFileSync(out, JSON.stringify(res));
const hist = {}; for (const r of res) hist[r.lv] = (hist[r.lv] || 0) + 1;
console.log(mode, "tries", tries, JSON.stringify(hist));
