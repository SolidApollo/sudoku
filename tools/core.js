"use strict";
// Sudoku-Kern: Backtracking-Löser und menschlicher Bewerter (Techniken nach Stufen)
const ROW = i => (i / 9) | 0, COL = i => i % 9, BOX = i => ((ROW(i) / 3) | 0) * 3 + ((COL(i) / 3) | 0);
const UNITS = [];
for (let r = 0; r < 9; r++) UNITS.push([...Array(9)].map((_, c) => r * 9 + c));
for (let c = 0; c < 9; c++) UNITS.push([...Array(9)].map((_, r) => r * 9 + c));
for (let b = 0; b < 9; b++) {
  const br = ((b / 3) | 0) * 3, bc = (b % 3) * 3, u = [];
  for (let k = 0; k < 9; k++) u.push((br + ((k / 3) | 0)) * 9 + bc + (k % 3));
  UNITS.push(u);
}
const PEERS = [...Array(81)].map((_, i) => {
  const s = new Set();
  for (const u of UNITS) if (u.includes(i)) u.forEach(j => j !== i && s.add(j));
  return [...s];
});
const SEES = [...Array(81)].map((_, i) => { const a = new Uint8Array(81); PEERS[i].forEach(p => a[p] = 1); return a; });
const ALL = 0x3FE;
const pc = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
const digitsOf = m => { const r = []; for (let d = 1; d <= 9; d++) if (m & (1 << d)) r.push(d); return r; };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function combos(arr, k, start = 0, cur = [], out = []) {
  if (cur.length === k) { out.push(cur.slice()); return out; }
  for (let i = start; i < arr.length; i++) { cur.push(arr[i]); combos(arr, k, i + 1, cur, out); cur.pop(); }
  return out;
}

function solve(grid, limit, random) {
  const g = grid.slice();
  const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = g[i]; if (!v) continue;
    const bit = 1 << v, r = ROW(i), c = COL(i), b = BOX(i);
    if ((rows[r] | cols[c] | boxes[b]) & bit) return { count: 0 };
    rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
  }
  let count = 0, first = null;
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  (function rec() {
    let best = -1, bestMask = 0, bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = ~(rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & ALL;
      const n = pc(m);
      if (n < bestN) { best = i; bestMask = m; bestN = n; if (n <= 1) break; }
    }
    if (best === -1) { count++; if (!first) first = g.slice(); return; }
    if (bestN === 0) return;
    const r = ROW(best), c = COL(best), b = BOX(best);
    for (const d of (random ? shuffle(digits.slice()) : digits)) {
      const bit = 1 << d;
      if (!(bestMask & bit)) continue;
      g[best] = d; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
      rec();
      g[best] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
      if (count >= limit) return;
    }
  })();
  return { count, solution: first };
}

/* ---------- Menschlicher Löser ----------
   Stufe 1: Naked/Hidden Single
   Stufe 2: Locked Candidates, Naked/Hidden Pair
   Stufe 3: Naked/Hidden Triple, X-Wing
   Stufe 4: XY-Wing, XYZ-Wing, Swordfish, Naked/Hidden Quad
   Stufe 5: Simple Coloring, XY-Chain, Jellyfish
   solution (optional) dient als Selbstkontrolle: jede Streichung wird gegen die Lösung geprüft. */
function grade(puzzle, solution, maxLevel = 5) {
  const v = puzzle.slice(), c = new Array(81).fill(0);
  for (let i = 0; i < 81; i++) if (!v[i]) {
    let used = 0; for (const p of PEERS[i]) if (v[p]) used |= 1 << v[p];
    c[i] = ALL & ~used;
  }
  const used = {}; let level = 0, steps = 0, bug = null;
  const place = (i, d) => {
    if (solution && solution[i] !== d) bug = bug || `falsch gesetzt ${i}=${d}`;
    v[i] = d; c[i] = 0; for (const p of PEERS[i]) c[p] &= ~(1 << d);
  };
  const elim = (i, mask) => {
    if (!(c[i] & mask)) return false;
    if (solution && (mask & (1 << solution[i]))) bug = bug || `falsch gestrichen ${i}`;
    c[i] &= ~mask; return true;
  };

  function nakedSingle() { for (let i = 0; i < 81; i++) if (!v[i] && pc(c[i]) === 1) { place(i, 31 - Math.clz32(c[i])); return true; } return false; }
  function hiddenSingle() {
    for (const u of UNITS) for (let d = 1; d <= 9; d++) {
      const bit = 1 << d; let spot = -1, n = 0;
      for (const i of u) { if (v[i] === d) { n = -1; break; } if (c[i] & bit) { spot = i; n++; } }
      if (n === 1) { place(spot, d); return true; }
    }
    return false;
  }
  function locked() {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      // Pointing: Box -> Zeile/Spalte
      for (let b = 18; b < 27; b++) {
        const cells = UNITS[b].filter(i => c[i] & bit); if (cells.length < 2) continue;
        for (const [f, off] of [[ROW, 0], [COL, 9]]) {
          const k = f(cells[0]); if (!cells.every(i => f(i) === k)) continue;
          let ch = false; for (const i of UNITS[off + k]) if (BOX(i) !== b - 18 && elim(i, bit)) ch = true;
          if (ch) return true;
        }
      }
      // Claiming: Zeile/Spalte -> Box
      for (let u = 0; u < 18; u++) {
        const cells = UNITS[u].filter(i => c[i] & bit); if (cells.length < 2) continue;
        const b = BOX(cells[0]); if (!cells.every(i => BOX(i) === b)) continue;
        let ch = false; for (const i of UNITS[18 + b]) if (!UNITS[u].includes(i) && elim(i, bit)) ch = true;
        if (ch) return true;
      }
    }
    return false;
  }
  function nakedSubset(k) {
    for (const u of UNITS) {
      const empt = u.filter(i => !v[i] && pc(c[i]) <= k); if (empt.length < k) continue;
      for (const set of combos(empt, k)) {
        let m = 0; for (const i of set) m |= c[i];
        if (pc(m) !== k) continue;
        let ch = false; for (const i of u) if (!v[i] && !set.includes(i) && elim(i, m)) ch = true;
        if (ch) return true;
      }
    }
    return false;
  }
  function hiddenSubset(k) {
    for (const u of UNITS) {
      const ds = []; for (let d = 1; d <= 9; d++) { const n = u.filter(i => c[i] & (1 << d)).length; if (n >= 1 && n <= k) ds.push(d); }
      if (ds.length < k) continue;
      for (const set of combos(ds, k)) {
        let m = 0; for (const d of set) m |= 1 << d;
        const cells = u.filter(i => c[i] & m);
        if (cells.length !== k) continue;
        let ch = false; for (const i of cells) if (elim(i, ALL & ~m)) ch = true;
        if (ch) return true;
      }
    }
    return false;
  }
  function fish(k) {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      for (const base of [0, 9]) { // 0: Zeilen als Basis, 9: Spalten als Basis
        const cover = base ? ROW : COL;
        const lines = [];
        for (let l = 0; l < 9; l++) { const cells = UNITS[base + l].filter(i => c[i] & bit); if (cells.length >= 2 && cells.length <= k) lines.push({ l, cells }); }
        if (lines.length < k) continue;
        for (const set of combos(lines, k)) {
          const cs = new Set(); for (const s of set) for (const i of s.cells) cs.add(cover(i));
          if (cs.size !== k) continue;
          const baseLines = set.map(s => s.l);
          let ch = false;
          for (const x of cs) for (const i of UNITS[(base ? 0 : 9) + x]) {
            const bl = base ? COL(i) : ROW(i);
            if (!baseLines.includes(bl) && elim(i, bit)) ch = true;
          }
          if (ch) return true;
        }
      }
    }
    return false;
  }
  function xyWing() {
    const bi = []; for (let i = 0; i < 81; i++) if (!v[i] && pc(c[i]) === 2) bi.push(i);
    for (const p of bi) {
      const [x, y] = digitsOf(c[p]);
      const wings = bi.filter(q => SEES[p][q] && c[q] !== c[p]);
      for (const a of wings) for (const b of wings) {
        if (a >= b) continue;
        const ma = c[a], mb = c[b];
        // a = {x,z}, b = {y,z}
        for (const [s, t] of [[x, y], [y, x]]) {
          if (!(ma & (1 << s)) || !(mb & (1 << t))) continue;
          const za = ma & ~(1 << s), zb = mb & ~(1 << t);
          if (za !== zb || (za & c[p])) continue;
          let ch = false; for (let i = 0; i < 81; i++) if (i !== a && i !== b && SEES[a][i] && SEES[b][i] && elim(i, za)) ch = true;
          if (ch) return true;
        }
      }
    }
    return false;
  }
  function xyzWing() {
    for (let p = 0; p < 81; p++) {
      if (v[p] || pc(c[p]) !== 3) continue;
      const wings = PEERS[p].filter(q => !v[q] && pc(c[q]) === 2 && (c[q] & c[p]) === c[q]);
      for (const a of wings) for (const b of wings) {
        if (a >= b || c[a] === c[b]) continue;
        const z = c[a] & c[b]; if (pc(z) !== 1) continue;
        let ch = false;
        for (let i = 0; i < 81; i++) if (i !== p && i !== a && i !== b && SEES[p][i] && SEES[a][i] && SEES[b][i] && elim(i, z)) ch = true;
        if (ch) return true;
      }
    }
    return false;
  }
  function coloring() {
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d, adj = new Map();
      for (const u of UNITS) {
        const cells = u.filter(i => c[i] & bit);
        if (cells.length === 2) {
          const [a, b] = cells;
          if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
          adj.get(a).push(b); adj.get(b).push(a);
        }
      }
      const color = new Map();
      for (const start of adj.keys()) {
        if (color.has(start)) continue;
        const comp = [[], []]; const stack = [start]; color.set(start, 0);
        while (stack.length) {
          const x = stack.pop(); comp[color.get(x)].push(x);
          for (const y of adj.get(x)) if (!color.has(y)) { color.set(y, 1 - color.get(x)); stack.push(y); }
        }
        if (comp[0].length + comp[1].length < 4) continue;
        // Farb-Widerspruch
        for (const k of [0, 1]) {
          const cs = comp[k];
          let clash = false;
          for (let a = 0; a < cs.length && !clash; a++) for (let b = a + 1; b < cs.length; b++) if (SEES[cs[a]][cs[b]]) { clash = true; break; }
          if (clash) { let ch = false; for (const i of cs) if (elim(i, bit)) ch = true; if (ch) return true; }
        }
        // Farb-Falle
        let ch = false;
        for (let i = 0; i < 81; i++) {
          if (!(c[i] & bit) || color.has(i)) continue;
          if (comp[0].some(x => SEES[x][i]) && comp[1].some(x => SEES[x][i]) && elim(i, bit)) ch = true;
        }
        if (ch) return true;
      }
    }
    return false;
  }
  function xyChain() {
    const bi = []; for (let i = 0; i < 81; i++) if (!v[i] && pc(c[i]) === 2) bi.push(i);
    for (const s of bi) for (const z of digitsOf(c[s])) {
      const zbit = 1 << z;
      const visited = new Set([s]);
      let found = false;
      const dfs = (cur, forced, depth) => {
        if (depth > 12 || found) return;
        for (const t of bi) {
          if (visited.has(t) || !SEES[cur][t] || !(c[t] & (1 << forced))) continue;
          const next = 31 - Math.clz32(c[t] & ~(1 << forced));
          if (next === z && depth >= 1) {
            let ch = false;
            for (let i = 0; i < 81; i++) if (i !== s && i !== t && SEES[s][i] && SEES[t][i] && elim(i, zbit)) ch = true;
            if (ch) { found = true; return; }
          }
          visited.add(t); dfs(t, next, depth + 1); visited.delete(t);
          if (found) return;
        }
      };
      dfs(s, 31 - Math.clz32(c[s] & ~zbit), 0);
      if (found) return true;
    }
    return false;
  }

  const TECH = [
    [1, "single", nakedSingle], [1, "hidden single", hiddenSingle],
    [2, "locked", locked], [2, "naked pair", () => nakedSubset(2)], [2, "hidden pair", () => hiddenSubset(2)],
    [3, "naked triple", () => nakedSubset(3)], [3, "hidden triple", () => hiddenSubset(3)], [3, "x-wing", () => fish(2)],
    [4, "xy-wing", xyWing], [4, "xyz-wing", xyzWing], [4, "swordfish", () => fish(3)],
    [4, "naked quad", () => nakedSubset(4)], [4, "hidden quad", () => hiddenSubset(4)],
    [5, "coloring", coloring], [5, "xy-chain", xyChain], [5, "jellyfish", () => fish(4)],
  ];
  let hardSteps = 0;
  for (;;) {
    if (v.every(x => x)) return { solved: true, level, used, hardSteps, bug };
    let progress = false;
    for (const [lv, name, fn] of TECH) {
      if (lv > maxLevel) break;
      if (fn()) {
        progress = true; steps++;
        if (lv > level) { level = lv; hardSteps = 0; }
        if (lv === level && lv > 1) hardSteps++;
        used[name] = (used[name] || 0) + 1;
        break;
      }
    }
    if (bug) return { solved: false, level, used, bug };
    if (!progress) return { solved: false, level, used, bug };
    for (let i = 0; i < 81; i++) if (!v[i] && !c[i]) return { solved: false, level, used, bug: "Widerspruch" };
  }
}

module.exports = { solve, grade, shuffle, PEERS, UNITS };
