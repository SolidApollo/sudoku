"use strict";
const { solve, grade, shuffle } = require("./core.js");
const fs = require("fs");
const pool = [...require("/tmp/h1.json"), ...require("/tmp/h2.json"), ...require("/tmp/h3.json")];
const N = 300;
const cats = {
  easy:    shuffle(require("/tmp/e.json")),
  medium:  shuffle(pool.filter(r => r.lv === 1)),
  hard:    shuffle(pool.filter(r => r.lv === 2 && r.hs >= 3)),
  expert:  shuffle(pool.filter(r => r.lv === 3 || (r.lv === 4 && r.hs === 1))),
  master:  shuffle(pool.filter(r => (r.lv === 4 && r.hs >= 2) || (r.lv === 5 && r.hs <= 2))),
  extreme: shuffle(pool.filter(r => r.lv === 5 && r.hs >= 4)),
};
const out = {}, report = {};
for (const [k, list] of Object.entries(cats)) {
  const seen = new Set(), picked = [];
  for (const r of list) {
    if (picked.length >= N) break;
    if (seen.has(r.p)) continue; seen.add(r.p);
    // Doppelte Prüfung: genau eine Lösung + vollständig logisch lösbar, jeder Schritt gegen die Lösung kontrolliert
    const p = [...r.p].map(Number);
    const s = solve(p, 2);
    if (s.count !== 1) throw new Error("nicht eindeutig " + r.p);
    const g = grade(p, s.solution);
    if (!g.solved || g.bug) throw new Error("nicht logisch lösbar " + r.p + " " + g.bug);
    picked.push(r.p.replace(/0/g, "."));
  }
  out[k] = picked.join("");
  const cl = picked.map(p => 81 - (p.match(/\./g) || []).length);
  report[k] = { count: picked.length, cluesAvg: (cl.reduce((a, b) => a + b, 0) / cl.length).toFixed(1), min: Math.min(...cl), max: Math.max(...cl) };
}
fs.writeFileSync(process.argv[2],
  "// Rätsel-Sammlung: jedes Rätsel hat genau eine Lösung und ist ohne Raten logisch lösbar (automatisch geprüft).\n" +
  "// 81 Zeichen pro Rätsel, '.' = leeres Feld.\nconst PUZZLES = " + JSON.stringify(out, null, 0).replace(/","/g, '",\n"') + ";\n");
console.log(JSON.stringify(report, null, 1));
