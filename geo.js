/* Geometry exam review (test of 30.12): prisms & polyhedra, perimeter & area of
   polygons, surface area, volume. Loaded before app.js; uses its globals
   (rand, el, shuffleInPlace, roundTopbar, commitCorrect, ...) at call time. */

// ---------- helpers ----------
const geoInt = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const geoPick = (arr) => arr[Math.floor(rand() * arr.length)];
const ltr = (s) => `<bdi dir="ltr">${s}</bdi>`;

function geoQueue() {
  // 15 questions: 4 solids, 4 polygons, 3 surface area, 4 volume
  return shuffleInPlace([
    geoPick(['solidName', 'solidKind']), 'solidCount', 'solidNet', 'solidNet',
    'polyTri', 'polyParaTrap', 'polyL', geoPick(['polyPerim', 'polyMissing', 'polyMissing']),
    'saCube', 'saBox', 'saPrism',
    geoPick(['volBox', 'volCube']), 'volMissing', 'volPrism', 'volPyramid',
  ]);
}

// ---------- solid drawings ----------
// Every convex solid is vertices + faces; hidden edges are computed, not hand drawn.
function geoPrism(n, r, h, turn) {
  const ring = (y) => Array.from({ length: n }, (_, i) => {
    const t = turn + (2 * Math.PI * i) / n;
    return [r * Math.cos(t), y, r * Math.sin(t)];
  });
  const faces = [ring(0).map((_, i) => i), ring(0).map((_, i) => n + i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n + ((i + 1) % n), n + i]);
  return { v: [...ring(-h / 2), ...ring(h / 2)], faces };
}

function geoPyramid(n, r, h, turn) {
  const base = Array.from({ length: n }, (_, i) => {
    const t = turn + (2 * Math.PI * i) / n;
    return [r * Math.cos(t), -h / 2, r * Math.sin(t)];
  });
  const faces = [base.map((_, i) => i)];
  for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
  return { v: [...base, [0, h / 2, 0]], faces };
}

function geoBox(w, h, d) {
  const v = [];
  for (const y of [-h / 2, h / 2]) v.push([-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2]);
  return { v, faces: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
}

// labels: [{edge:[i,j], text}]
function geoSolidSVG(solid, labels = []) {
  const yaw = -0.36, pitch = 0.42;
  const rot = solid.v.map(([x, y, z]) => {
    const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
    const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
    return [x1, y * Math.cos(pitch) - z1 * Math.sin(pitch), y * Math.sin(pitch) + z1 * Math.cos(pitch)];
  });
  const mid = (ids) => [0, 1, 2].map((k) => ids.reduce((s, i) => s + rot[i][k], 0) / ids.length);
  const centre = mid(rot.map((_, i) => i));
  const edges = new Map();
  for (const f of solid.faces) {
    const [a, b, c] = f.map((i) => rot[i]);
    const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]);
    let nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const out = mid(f).map((m, k) => m - centre[k]);
    if (nrm[0] * out[0] + nrm[1] * out[1] + nrm[2] * out[2] < 0) nrm = nrm.map((q) => -q);
    const visible = nrm[2] > 1e-6;
    f.forEach((i, k) => {
      const j = f[(k + 1) % f.length];
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      edges.set(key, edges.get(key) || visible);
    });
  }
  const W = 260, H = 200, pad = 34;
  const xs = rot.map((p) => p[0]), ys = rot.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min((W - 2 * pad) / (maxX - minX), (H - 2 * pad) / (maxY - minY));
  const pts = rot.map((p) => [W / 2 + (p[0] - (minX + maxX) / 2) * s, H / 2 - (p[1] - (minY + maxY) / 2) * s]);
  const lines = [...edges].sort((a, b) => a[1] - b[1]).map(([key, visible]) => {
    const [i, j] = key.split('-').map(Number);
    return `<line x1="${pts[i][0].toFixed(1)}" y1="${pts[i][1].toFixed(1)}" x2="${pts[j][0].toFixed(1)}" y2="${pts[j][1].toFixed(1)}" stroke="#7b4dff" stroke-width="${visible ? 3.5 : 2}" stroke-linecap="round"${visible ? '' : ' stroke-dasharray="5 6" opacity=".6"'}/>`;
  }).join('');
  const texts = labels.map(({ edge: [i, j], text }) => {
    const x = (pts[i][0] + pts[j][0]) / 2, y = (pts[i][1] + pts[j][1]) / 2;
    const dx = x - W / 2, dy = y - H / 2, len = Math.hypot(dx, dy) || 1;
    return geoText(x + (dx / len) * 17, y + (dy / len) * 17 + 7, text);
  }).join('');
  return geoSVG(W, H, lines + texts);
}

function geoRoundSVG(kind) {
  const line = 'fill="none" stroke="#7b4dff" stroke-width="3.5"';
  const dash = 'fill="none" stroke="#7b4dff" stroke-width="2" stroke-dasharray="5 6" opacity=".6"';
  const body = {
    cylinder: `<ellipse cx="130" cy="45" rx="60" ry="18" ${line}/><path d="M70 45V150M190 45V150" ${line}/><path d="M70 150A60 18 0 0 0 190 150" ${line}/><path d="M70 150A60 18 0 0 1 190 150" ${dash}/>`,
    cone: `<path d="M70 150L130 30L190 150" ${line}/><path d="M70 150A60 18 0 0 0 190 150" ${line}/><path d="M70 150A60 18 0 0 1 190 150" ${dash}/>`,
    sphere: `<circle cx="130" cy="100" r="70" ${line}/><path d="M60 100A70 20 0 0 0 200 100" ${line}/><path d="M60 100A70 20 0 0 1 200 100" ${dash}/>`,
  }[kind];
  return geoSVG(260, 200, body);
}

function geoSVG(W, H, body) {
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="ltr" aria-hidden="true">${body}</svg>`;
}
function geoText(x, y, t) {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="20" font-weight="900" fill="#ff5db1">${t}</text>`;
}
function geoShape(points, extra) {
  return geoSVG(260, 190, `<polygon points="${points}" fill="#e8f0ff" stroke="#7b4dff" stroke-width="3.5" stroke-linejoin="round"/>${extra}`);
}
function geoHeight(x, top, bottom, label) {
  return `<path d="M${x} ${top}V${bottom}" stroke="#21c1a6" stroke-width="3" stroke-dasharray="6 4"/>` +
    `<path d="M${x} ${bottom - 11}h11v11" fill="none" stroke="#21c1a6" stroke-width="2"/>` +
    geoText(x + 24, (top + bottom) / 2 + 7, label);
}

// ---------- nets (unfolded solids) ----------
// regular n-gon sharing the edge p0→p1, grown to the left of that direction
function geoPolyOnEdge(p0, p1, n) {
  const pts = [p0, p1];
  let [dx, dy] = [p1[0] - p0[0], p1[1] - p0[1]];
  const t = (2 * Math.PI) / n;
  for (let i = 2; i < n; i++) {
    [dx, dy] = [dx * Math.cos(t) - dy * Math.sin(t), dx * Math.sin(t) + dy * Math.cos(t)];
    const q = pts[pts.length - 1];
    pts.push([q[0] + dx, q[1] + dy]);
  }
  return pts;
}

function geoPrismNet(widths, h, capN, capD) {
  const polys = [];
  let x = 0, capX = 0, capW = 0;
  widths.forEach((w, i) => {
    polys.push([[x, 0], [x + w, 0], [x + w, h], [x, h]]);
    if (i === (widths.length > 3 ? 2 : 1)) { capX = x; capW = w; }
    x += w;
  });
  if (capD) { // box: rectangular caps
    for (const [a, b] of [[-capD, 0], [h, h + capD]]) polys.push([[capX, a], [capX + capW, a], [capX + capW, b], [capX, b]]);
  } else {
    polys.push(geoPolyOnEdge([capX + capW, 0], [capX, 0], capN));
    polys.push(geoPolyOnEdge([capX, h], [capX + capW, h], capN));
  }
  return polys;
}

function geoPyramidNet(n, side, slant) {
  const base = geoPolyOnEdge([0, 0], [side, 0], n);
  const polys = [base];
  base.forEach((a, i) => {
    const b = base[(i + 1) % n];
    const ex = (b[0] - a[0]) / side, ey = (b[1] - a[1]) / side;
    polys.push([a, b, [(a[0] + b[0]) / 2 + ey * slant, (a[1] + b[1]) / 2 - ex * slant]]);
  });
  return polys;
}

const GEO_NETS = {
  cube: () => geoPrismNet([1, 1, 1, 1], 1, 4, 1),
  box: () => geoPrismNet([1.7, 0.9, 1.7, 0.9], 1.1, 4, 0.9),
  triPrism: () => geoPrismNet([1, 1, 1], 1.6, 3),
  pentPrism: () => geoPrismNet([1, 1, 1, 1, 1], 2, 5),
  triPyr: () => geoPyramidNet(3, 1, 0.866),
  sqPyr: () => geoPyramidNet(4, 1, 1.15),
  pentPyr: () => geoPyramidNet(5, 1, 1.5),
};

function geoNetSVG(polys) {
  const all = polys.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const W = 260, H = 200, s = Math.min((W - 12) / (maxX - minX), (H - 12) / (maxY - minY));
  const body = polys.map((poly) => `<polygon points="${poly.map(([x, y]) =>
    `${(W / 2 + (x - (minX + maxX) / 2) * s).toFixed(1)},${(H / 2 + (y - (minY + maxY) / 2) * s).toFixed(1)}`).join(' ')}" fill="#e8f0ff" stroke="#7b4dff" stroke-width="2.5" stroke-linejoin="round"/>`).join('');
  return geoSVG(W, H, body);
}

// ---------- question builders ----------
const GEO_SOLIDS = {
  triPrism: { he: 'מנסרה משולשת', kind: 'prism', n: 3, make: () => geoPrism(3, 1, 1.7, 1.22) },
  pentPrism: { he: 'מנסרה מחומשת', kind: 'prism', n: 5, make: () => geoPrism(5, 1, 1.5, 1.21) },
  hexPrism: { he: 'מנסרה משושה', kind: 'prism', n: 6, make: () => geoPrism(6, 1, 1.5, 2.59) },
  box: { he: 'תיבה', kind: 'prism', n: 4, make: () => geoBox(2.3, 1.2, 1.2) },
  cube: { he: 'קובייה', kind: 'prism', n: 4, make: () => geoBox(1.5, 1.5, 1.5) },
  triPyr: { he: 'פירמידה משולשת', kind: 'pyramid', n: 3, make: () => geoPyramid(3, 1.2, 1.8, 3.5) },
  sqPyr: { he: 'פירמידה מרובעת', kind: 'pyramid', n: 4, make: () => geoPyramid(4, 1.2, 1.8, 1.44) },
  pentPyr: { he: 'פירמידה מחומשת', kind: 'pyramid', n: 5, make: () => geoPyramid(5, 1.2, 1.8, 1.84) },
  hexPyr: { he: 'פירמידה משושה', kind: 'pyramid', n: 6, make: () => geoPyramid(6, 1.2, 1.8, 2.78) },
};
const GEO_ROUND = { cylinder: 'גליל', cone: 'חרוט', sphere: 'כדור' };

function geoCounts(s) {
  return s.kind === 'prism'
    ? { faces: s.n + 2, edges: 3 * s.n, vertices: 2 * s.n }
    : { faces: s.n + 1, edges: 2 * s.n, vertices: s.n + 1 };
}

// pick an unused key so one session doesn't repeat the same solid
function geoFresh(keys, tag) {
  const unused = keys.filter((k) => !recentHas(`${tag}:${k}`, 40));
  const k = geoPick(unused.length ? unused : keys);
  remember(`${tag}:${k}`);
  return k;
}

// numeric options: typical mistakes first, then near misses
function geoNumOptions(answer, mistakes) {
  const set = new Set([answer]);
  for (const m of mistakes) if (set.size < 4 && Number.isInteger(m) && m > 0) set.add(m);
  const step = answer >= 30 ? Math.max(2, Math.round(answer / 10)) : 1;
  for (let i = 1; set.size < 4; i++) {
    set.add(answer + i * step);
    if (set.size < 4 && answer - i * step > 0) set.add(answer - i * step);
  }
  return shuffleInPlace([...set]).map((v) => ({ v, correct: v === answer }));
}

function geoNumeric(q, svg, answer, unit, mistakes, formula, calc) {
  const options = geoNumOptions(answer, mistakes).map((o) => ({ ...o, label: `${ltr(o.v)} ${unit}`.trim() }));
  return { q, svg, answer, options, hint: formula, explain: `${ltr(`${calc} = ${answer}`)} ${unit}` };
}

const GEO_MAKERS = {
  isPyramid() { return geoIsQuestion(GEO_PYRAMID_CARDS, 'isPyr', 'פירמידה'); },
  isPrism() { return geoIsQuestion(GEO_PRISM_CARDS, 'isPri', 'מנסרה'); },
  countWord() {
    const [kind, n] = geoFresh(['pyramid-6', 'prism-8', 'pyramid-4', 'prism-5', 'pyramid-8', 'prism-3', 'pyramid-5', 'prism-6'], 'word').split('-');
    const N = Number(n), c = geoCounts({ kind, n: N });
    const [what, value] = geoPick([['פאות במעטפת', N], ['פאות', c.faces], ['צלעות (מקצועות)', c.edges], ['קודקודים', c.vertices]]);
    const name = kind === 'prism' ? PRI(N) : PYR(N);
    const p = geoNumeric(`כמה ${what} יש ב${name}?`, '', value, '', [N, c.faces, c.edges, c.vertices],
      'המעטפת היא כל הפאות חוץ מהבסיסים.', '');
    p.explain = `${name}: ${ltr(N)} פאות במעטפת, ${ltr(c.faces)} פאות, ${ltr(c.edges)} צלעות, ${ltr(c.vertices)} קודקודים`;
    return p;
  },
  byBase() {
    const n = +geoFresh(['3', '4', '5', '6', '8'], 'base');
    const prism = rand() < 0.5;
    const right = prism ? PRI(n) : PYR(n);
    const wrongBase = geoPick([3, 4, 5, 6, 8].filter((k) => k !== n));
    const clue = prism ? '2 בסיסים' : 'בסיס אחד';
    const shape = { 3: 'משולש', 4: 'מרובע', 5: 'מחומש', 6: 'משושה', 8: 'מתומן' }[n];
    return geoText4(`לגוף יש ${clue} בצורת ${shape}, ${prism ? 'ופאות צדדיות שהן מלבנים' : 'ופאות צדדיות שהן משולשים'}. מה שמו?`,
      right, [prism ? PYR(n) : PRI(n), PRI(wrongBase), PYR(wrongBase)], 'סוג הגוף לפי הפאות הצדדיות, והשם לפי הבסיס.');
  },
  define() {
    const [q, right, wrong] = GEO_TERMS[geoFresh(Object.keys(GEO_TERMS), 'term')];
    return geoText4(q, right, wrong, 'חשבי על תיבה: מה רואים ונוגעים בו?');
  },
  descPyramid() {
    return geoText4('איזה תיאור מתאים לפירמידה?', 'בסיס אחד שהוא מצולע, ופאות משולשות שנפגשות בקודקוד ראש', [
      'שני בסיסים זהים ומקבילים, ופאות מלבניות', 'בסיס עגול אחד וקודקוד ראש', 'שני בסיסים משולשים שנפגשים בקודקוד ראש',
    ], 'כמה בסיסים יש? איזו צורה יש לפאות בצדדים?');
  },
  descPrism() {
    return geoText4('איזה תיאור מתאים למנסרה ישרה?', 'שני בסיסים שהם מצולעים זהים ומקבילים, ופאות צד מלבניות', [
      'בסיס אחד, ופאות משולשות שנפגשות בקודקוד', 'שני בסיסים עגולים ומשטח מעוגל', 'שני בסיסים בגדלים שונים, ופאות צד משולשות',
    ], 'כמה בסיסים יש? איזו צורה יש לפאות בצדדים?');
  },
  descDiff() {
    return geoText4('מה ההבדל בין מנסרה מחומשת לפירמידה מחומשת?', 'למנסרה 2 בסיסים ופאות מלבניות; לפירמידה בסיס 1 ופאות משולשות', [
      'למנסרה בסיס מחומש ולפירמידה בסיס משולש', 'למנסרה 5 פאות ולפירמידה 10 פאות', 'אין הבדל, לשתיהן בסיס מחומש',
    ], 'לשתיהן בסיס מחומש — מה שונה?');
  },
  solidName() {
    const round3 = rand() < 0.25;
    const key = geoFresh(Object.keys(round3 ? GEO_ROUND : GEO_SOLIDS), 'name');
    const name = round3 ? GEO_ROUND[key] : GEO_SOLIDS[key].he;
    const all = [...Object.values(GEO_SOLIDS).map((s) => s.he), ...Object.values(GEO_ROUND)]
      // a cube is also a box, so never offer "box" against a cube
      .filter((n) => n !== name && !(name === 'קובייה' && n === 'תיבה'));
    const options = shuffleInPlace([name, ...shuffleInPlace(all).slice(0, 3)]).map((n) => ({ v: n, label: n, correct: n === name }));
    return {
      q: 'איזה גוף זה?', svg: round3 ? geoRoundSVG(key) : geoSolidSVG(GEO_SOLIDS[key].make()), answer: name, options,
      hint: 'במנסרה שני בסיסים זהים. בפירמידה בסיס אחד וקודקוד ראש.', explain: `זו ${name}${name === 'תיבה' || name === 'קובייה' ? ' (מנסרה מרובעת)' : ''}`.replace('זו כדור', 'זה כדור').replace('זו גליל', 'זה גליל').replace('זו חרוט', 'זה חרוט'),
    };
  },
  solidKind() {
    const round3 = rand() < 0.35;
    const key = geoFresh(Object.keys(round3 ? GEO_ROUND : GEO_SOLIDS), 'kind');
    const kind = round3 ? 'none' : GEO_SOLIDS[key].kind;
    const labels = { prism: 'מנסרה', pyramid: 'פירמידה', none: 'לא פאון' };
    return {
      q: 'מנסרה, פירמידה, או גוף שאינו פאון?', svg: round3 ? geoRoundSVG(key) : geoSolidSVG(GEO_SOLIDS[key].make()), answer: labels[kind],
      options: Object.entries(labels).map(([k, label]) => ({ v: label, label, correct: k === kind })),
      hint: 'בפאון כל הפאות הן מצולעים — אין משטחים עגולים.',
      explain: kind === 'none' ? 'יש משטח עגול, לכן זה לא פאון' : `זו ${GEO_SOLIDS[key].he}, ולכן ${labels[kind]}`,
    };
  },
  solidCount() {
    const key = geoFresh(Object.keys(GEO_SOLIDS), 'count');
    const s = GEO_SOLIDS[key];
    const c = geoCounts(s);
    const what = geoPick(['faces', 'edges', 'vertices']);
    const he = { faces: 'פאות', edges: 'מקצועות (צלעות)', vertices: 'קודקודים' }[what];
    const p = geoNumeric(`כמה ${he} יש ל${s.he}?`, geoSolidSVG(s.make()), c[what], '',
      [c.faces, c.edges, c.vertices, c[what] - 2, c[what] + 2], 'הקווים המקווקווים נמצאים מאחור — גם אותם סופרים.', '');
    p.explain = `${s.he}: ${ltr(c.faces)} פאות, ${ltr(c.edges)} מקצועות, ${ltr(c.vertices)} קודקודים`;
    return p;
  },
  solidNet() {
    const key = geoFresh(Object.keys(GEO_NETS), 'net');
    const name = GEO_SOLIDS[key].he;
    const others = Object.keys(GEO_NETS).map((k) => GEO_SOLIDS[k].he)
      .filter((n) => n !== name && !(name === 'קובייה' && n === 'תיבה'));
    const options = shuffleInPlace([name, ...shuffleInPlace(others).slice(0, 3)]).map((n) => ({ v: n, label: n, correct: n === name }));
    return {
      q: 'זו פריסה של איזה גוף?', svg: geoNetSVG(GEO_NETS[key]()), answer: name, options,
      hint: 'במנסרה: שורה של מלבנים ושני בסיסים. בפירמידה: בסיס אחד ומשולשים סביבו.', explain: `זו פריסה של ${name}`,
    };
  },
  polyMissing() {
    const b = geoInt(4, 12), h = 2 * geoInt(2, 6);
    const shape = geoPick([
      { name: 'המשולש', part: 'הגובה', area: (b * h) / 2, calc: `${(b * h) / 2} × 2 : ${b}`, hint: 'כופלים את השטח ב-2 ומחלקים בבסיס' },
      { name: 'המקבילית', part: 'הגובה', area: b * h, calc: `${b * h} : ${b}`, hint: 'מחלקים את השטח בבסיס' },
      { name: 'המלבן', part: 'הרוחב', area: b * h, calc: `${b * h} : ${b}`, hint: 'מחלקים את השטח באורך' },
    ]);
    const base = shape.name === 'המלבן' ? 'האורך' : 'הבסיס';
    return geoNumeric(`שטח ${shape.name} ${ltr(shape.area)} סמ״ר, ${base} ${ltr(b)} ס״מ. מה ${shape.part}?`, '',
      h, 'ס״מ', [h / 2, h * 2, shape.area - b], shape.hint, shape.calc);
  },
  polyTri() {
    let b, h;
    do { b = geoInt(4, 14); h = geoInt(3, 12); } while ((b * h) % 2);
    return geoNumeric('מה שטח המשולש?', geoShape('40,155 220,155 95,30', geoHeight(95, 30, 155, h) + geoText(130, 180, b)),
      (b * h) / 2, 'סמ״ר', [b * h, b + h, (b * h) / 2 + b], 'שטח משולש = בסיס כפול גובה, לחלק ב-2', `${b} × ${h} : 2`);
  },
  polyParaTrap() {
    const pick = rand();
    if (pick < 0.25) {
      const side = geoInt(5, 12), h = geoInt(3, side - 1);
      return geoNumeric('מה שטח המעוין?', geoShape('90,45 215,45 170,150 45,150', geoHeight(90, 45, 150, h) + geoText(108, 176, side)),
        side * h, 'סמ״ר', [4 * side, side * side, (side * h) / 2], 'מעוין הוא מקבילית: שטח = צלע כפול הגובה לצלע', `${side} × ${h}`);
    }
    if (pick < 0.6) {
      const b = geoInt(5, 14), h = geoInt(3, 10), side = h + geoInt(1, 3);
      return geoNumeric('מה שטח המקבילית?', geoShape('75,45 235,45 190,150 30,150', geoHeight(75, 45, 150, h) + geoText(110, 176, b) + geoText(38, 92, side)),
        b * h, 'סמ״ר', [b * side, 2 * (b + side), (b * h) / 2], 'שטח מקבילית = בסיס כפול הגובה לבסיס', `${b} × ${h}`);
    }
    let a, b, h;
    do { a = geoInt(3, 8); b = a + geoInt(2, 7); h = geoInt(3, 9); } while (((a + b) * h) % 2);
    return geoNumeric('מה שטח הטרפז?', geoShape('80,45 175,45 225,150 35,150', geoHeight(80, 45, 150, h) + geoText(128, 34, a) + geoText(130, 176, b)),
      ((a + b) * h) / 2, 'סמ״ר', [(a + b) * h, b * h, a * h], 'שטח טרפז = (סכום הבסיסים) כפול הגובה, לחלק ב-2', `(${a} + ${b}) × ${h} : 2`);
  },
  polyL() {
    const W = geoInt(7, 12), H = geoInt(6, 10), cw = geoInt(2, W - 3), ch = geoInt(2, H - 3);
    const svg = geoShape('40,30 140,30 140,90 220,90 220,160 40,160',
      geoText(90, 22, W - cw) + geoText(156, 67, ch) + geoText(182, 82, cw) + geoText(238, 132, H - ch) + geoText(130, 184, W) + geoText(22, 102, H));
    if (rand() < 0.5) {
      return geoNumeric('מה היקף הצורה?', svg, 2 * (W + H), 'ס״מ', [W * H - cw * ch, W + H, 2 * (W + H) - cw - ch],
        'היקף = סכום כל הצלעות מסביב', `${W - cw} + ${ch} + ${cw} + ${H - ch} + ${W} + ${H}`);
    }
    return geoNumeric('מה שטח הצורה?', svg, W * H - cw * ch, 'סמ״ר', [W * H, 2 * (W + H), W * H + cw * ch],
      'מלבן גדול פחות הפינה החסרה', `${W} × ${H} − ${cw} × ${ch}`);
  },
  polyPerim() {
    if (rand() < 0.2) {
      const a = geoInt(3, 12);
      return geoNumeric('מה היקף המעוין?', geoShape('90,45 215,45 170,150 45,150', geoText(108, 176, a)),
        4 * a, 'ס״מ', [2 * a, 3 * a, a * a], 'במעוין כל 4 הצלעות שוות', `4 × ${a}`);
    }
    const [n, name] = geoPick([[3, 'משולש'], [5, 'מחומש'], [6, 'משושה'], [8, 'מתומן']]);
    const side = geoInt(3, 12);
    const pts = Array.from({ length: n }, (_, i) => {
      const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
      return [130 + 70 * Math.cos(t), 95 + 70 * Math.sin(t)];
    });
    const svg = geoShape(pts.map((p) => p.map((q) => q.toFixed(1)).join(',')).join(' '), geoText(130, 102, side));
    if (rand() < 0.35) {
      return geoNumeric(`היקף ${name} משוכלל הוא ${ltr(n * side)} ס״מ. מה אורך כל צלע?`, geoShape(pts.map((p) => p.join(',')).join(' '), geoText(130, 102, '?')),
        side, 'ס״מ', [n * side - n, side + n, side * 2], 'במצולע משוכלל כל הצלעות שוות', `${n * side} : ${n}`);
    }
    return geoNumeric(`${name} משוכלל, אורך צלע ${ltr(side)} ס״מ. מה ההיקף?`, svg, n * side, 'ס״מ',
      [(n - 1) * side, (n + 1) * side, n + side], 'היקף = מספר הצלעות כפול אורך צלע', `${n} × ${side}`);
  },
  saCube() {
    const a = geoInt(2, 10);
    return geoNumeric('מה שטח הפנים של הקובייה?', geoSolidSVG(geoBox(1.5, 1.5, 1.5), [{ edge: [0, 1], text: a }]),
      6 * a * a, 'סמ״ר', [a * a * a, 4 * a * a, a * a], 'לקובייה 6 פאות ריבועיות זהות', `6 × ${a} × ${a}`);
  },
  saBox() {
    const a = geoInt(3, 9), b = geoInt(2, 6), c = geoInt(2, 7);
    const sa = 2 * (a * b + a * c + b * c);
    return geoNumeric('מה שטח הפנים של התיבה?', geoBoxSVG(a, c, b), sa, 'סמ״ר', [a * b * c, sa / 2, sa - 2 * a * b],
      'יש 3 זוגות של פאות: מחשבים כל אחת, מחברים וכופלים ב-2', `2 × (${a}×${b} + ${a}×${c} + ${b}×${c})`);
  },
  saPrism() {
    const [x, y, z] = geoPick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]);
    const h = geoInt(3, 10);
    const sa = x * y + (x + y + z) * h;
    return geoNumeric(`מנסרה משולשת. הבסיס משולש ישר זווית: ניצבים ${ltr(x)} ו-${ltr(y)} ס״מ, יתר ${ltr(z)} ס״מ. גובה המנסרה ${ltr(h)} ס״מ. מה שטח הפנים?`,
      geoSolidSVG(geoPrism(3, 1, 1.7, 1.22)), sa, 'סמ״ר', [(x + y + z) * h, (x * y) / 2 + (x + y + z) * h, (x * y * h) / 2],
      'שני בסיסים משולשים + שלושה מלבנים', `2 × (${x}×${y}:2) + (${x}+${y}+${z}) × ${h}`);
  },
  volBox() {
    const a = geoInt(3, 10), b = geoInt(2, 8), c = geoInt(2, 8);
    return geoNumeric('מה נפח התיבה?', geoBoxSVG(a, c, b), a * b * c, 'סמ״ק', [2 * (a * b + a * c + b * c), a * b + c, a + b + c],
      'נפח תיבה = אורך כפול רוחב כפול גובה', `${a} × ${b} × ${c}`);
  },
  volCube() {
    const a = geoInt(2, 10);
    return geoNumeric('מה נפח הקובייה?', geoSolidSVG(geoBox(1.5, 1.5, 1.5), [{ edge: [0, 1], text: a }]),
      a * a * a, 'סמ״ק', [6 * a * a, 3 * a, a * a], 'נפח קובייה = צלע כפול צלע כפול צלע', `${a} × ${a} × ${a}`);
  },
  volMissing() {
    const a = geoInt(3, 9), b = geoInt(2, 6), c = geoInt(2, 8);
    return geoNumeric(`נפח התיבה ${ltr(a * b * c)} סמ״ק. מה הגובה?`, geoBoxSVG(a, '?', b), c, 'ס״מ',
      [a * b, a * b * c - a * b, c + 2], 'גובה = נפח לחלק בשטח הבסיס (אורך כפול רוחב)', `${a * b * c} : (${a} × ${b})`);
  },
  volPyramid() {
    let a, h;
    do { a = geoInt(3, 9); h = geoInt(3, 12); } while ((a * a * h) % 3);
    return geoNumeric(`פירמידה ריבועית: צלע הבסיס ${ltr(a)} ס״מ, גובה הפירמידה ${ltr(h)} ס״מ. מה הנפח?`,
      geoSolidSVG(GEO_SOLIDS.sqPyr.make()), (a * a * h) / 3, 'סמ״ק', [a * a * h, (a * a * h) / 2, a * h],
      'נפח פירמידה = שטח הבסיס כפול הגובה, לחלק ב-3', `${a} × ${a} × ${h} : 3`);
  },
  volPrism() {
    const n = geoPick([3, 5, 6]);
    const base = geoInt(4, 30), h = geoInt(3, 10);
    const name = { 3: 'משולשת', 5: 'מחומשת', 6: 'משושה' }[n];
    return geoNumeric(`מנסרה ${name}: שטח הבסיס ${ltr(base)} סמ״ר, הגובה ${ltr(h)} ס״מ. מה הנפח?`,
      geoSolidSVG(geoPrism(n, 1, 1.6, { 3: 1.22, 5: 1.21, 6: 2.59 }[n])), base * h, 'סמ״ק', [base + h, (base * h) / 2, base * h * n],
      'נפח מנסרה = שטח הבסיס כפול הגובה', `${base} × ${h}`);
  },
};

// ---------- "prism or pyramid?" practice, built like the class exam ----------
const GEO_BASE = { 3: 'משולשת', 4: 'מרובעת', 5: 'מחומשת', 6: 'משושה', 8: 'מתומנת' };

function geoSolidsQueue() {
  // names and types lead: 3 name, 2 type, 1 name-by-base; then pyramid/prism, counting and words
  return shuffleInPlace([
    'solidName', 'solidName', 'solidName',
    'solidKind', 'solidKind',
    'byBase',
    'isPyramid', 'isPyramid',
    'isPrism', 'isPrism',
    'define',
    'countWord', 'countWord',
    geoPick(['descPyramid', 'descPrism', 'descDiff']),
    'solidNet',
  ]);
}

// lay a solid on its side
const geoTip = (s) => ({ faces: s.faces, v: s.v.map(([x, y, z]) => [y, -x, z]) });
// cut-off pyramid: a prism whose top is smaller than its base
function geoFrustum(n, turn) {
  const s = geoPrism(n, 1.3, 1.4, turn);
  return { faces: s.faces, v: s.v.map((p, i) => (i < n ? p : [p[0] * 0.45, p[1], p[2] * 0.45])) };
}
// two pyramids glued base to base
function geoDouble() {
  const s = geoPyramid(4, 1.1, 2, 1.44);
  const v = [...s.v.slice(0, 4).map(([x, , z]) => [x, 0, z]), [0, 1.2, 0], [0, -1.2, 0]];
  return { v, faces: [0, 1, 2, 3].flatMap((i) => [[i, (i + 1) % 4, 4], [i, (i + 1) % 4, 5]]) };
}

// drawings with a dented base are listed point by point
function geoFlatSVG(points, solid, dashed, extra = '') {
  const line = (pair, hidden) => {
    const [a, b] = pair.split('').map((c) => points[c]);
    return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#7b4dff" stroke-width="${hidden ? 2 : 3.5}" stroke-linecap="round"${hidden ? ' stroke-dasharray="5 6" opacity=".6"' : ''}/>`;
  };
  return geoSVG(260, 200, dashed.map((p) => line(p, true)).join('') + solid.map((p) => line(p, false)).join('') + extra);
}
const geoStarPyramid = () => geoFlatSVG(
  { n: [205, 18], a: [196, 80], e: [245, 102], b: [200, 110], s: [178, 180], c: [176, 108], w: [130, 84], d: [180, 76], P: [20, 108] },
  ['na', 'ae', 'eb', 'bs', 'sc', 'cw', 'wd', 'dn', 'Pn', 'Pw', 'Ps'], ['Pe']);
const geoDentedPrism = () => geoFlatSVG(
  { A: [55, 45], B: [150, 48], C: [210, 90], D: [135, 70], E: [95, 105], a: [55, 120], b: [150, 123], c: [210, 165], d: [135, 145], e: [95, 180] },
  ['AB', 'BC', 'CD', 'DE', 'EA', 'Aa', 'Cc', 'Dd', 'Ee', 'ae', 'ed', 'dc'], ['Bb', 'ab', 'bc']);
const geoCurvedBase = () => geoFlatSVG(
  { T: [130, 25], L: [40, 135], F: [140, 170], R: [225, 118] }, ['TL', 'TF', 'TR', 'LF', 'FR'], [],
  '<path d="M40 135Q120 60 225 118" fill="none" stroke="#7b4dff" stroke-width="2" stroke-dasharray="5 6" opacity=".6"/>');

const geoDraw = (key) => geoSolidSVG(GEO_SOLIDS[key].make());
const PYR = (n) => `פירמידה ${GEO_BASE[n]}`;
const PRI = (n) => `מנסרה ${GEO_BASE[n]}`;

// [drawing, correct name or null when it is not one, why]
const GEO_PYRAMID_CARDS = {
  p3: [() => geoDraw('triPyr'), PYR(3), 'בסיס משולש וקודקוד ראש אחד'],
  p4: [() => geoDraw('sqPyr'), PYR(4), 'בסיס מרובע וקודקוד ראש אחד'],
  p6: [() => geoDraw('hexPyr'), PYR(6), 'בסיס משושה וקודקוד ראש אחד'],
  lying: [() => geoSolidSVG(geoTip(geoPyramid(4, 1, 2.6, 0.5))), PYR(4), 'היא שוכבת על הצד, אבל הבסיס הוא המרובע'],
  star: [geoStarPyramid, PYR(8), 'הבסיס הוא כוכב עם 8 צלעות, וכל הפאות האחרות נפגשות בקודקוד אחד'],
  cut: [() => geoSolidSVG(geoFrustum(5, 1.21)), null, 'הראש חתוך: אין קודקוד ראש'],
  double: [() => geoSolidSVG(geoDouble()), null, 'אלה שתי פירמידות מודבקות'],
  curved: [geoCurvedBase, null, 'צלע אחת בבסיס עגולה, לכן הבסיס אינו מצולע'],
  prism: [() => geoDraw('triPrism'), null, 'יש שני בסיסים, אז זו מנסרה'],
};
const GEO_PRISM_CARDS = {
  box: [() => geoDraw('box'), `${PRI(4)} (תיבה)`, 'שני בסיסים מרובעים זהים ומקבילים'],
  tri: [() => geoDraw('triPrism'), PRI(3), 'שני בסיסים משולשים זהים ומקבילים'],
  hex: [() => geoDraw('hexPrism'), PRI(6), 'שני בסיסים משושים זהים ומקבילים'],
  lying: [() => geoSolidSVG(geoTip(geoPrism(3, 1, 2.4, 0.3))), PRI(3), 'היא שוכבת, אבל שני המשולשים הם הבסיסים'],
  dented: [geoDentedPrism, PRI(5), 'הבסיס הוא מחומש "שקוע" — וגם הוא מצולע'],
  cut: [() => geoSolidSVG(geoFrustum(4, 0.5)), null, 'שני ה"בסיסים" בגדלים שונים'],
  pyramid: [() => geoDraw('pentPyr'), null, 'יש בסיס אחד וקודקוד ראש, אז זו פירמידה'],
  cylinder: [() => geoRoundSVG('cylinder'), null, 'הבסיסים עגולים, לא מצולעים'],
  cone: [() => geoRoundSVG('cone'), null, 'יש לו בסיס עגול אחד, והוא לא פאון'],
  sphere: [() => geoRoundSVG('sphere'), null, 'אין לו פאות, והוא לא פאון'],
};

// wording follows the class booklet: [question, answer, wrong answers]
const GEO_TERMS = {
  body: ['מה זה פאון?', 'גוף שכל הפאות שלו הן מצולעים', ['גוף שיש לו משטח עגול', 'צורה שטוחה עם צלעות ישרות', 'גוף שיש לו בסיס אחד בלבד']],
  face: ['מה זו פאה?', 'משטח שטוח של הגוף', ['קו שבו נפגשות 2 פאות', 'נקודת מפגש של מקצועות', 'המרחב שבתוך הגוף']],
  edge: ['מה זה מקצוע?', 'קו שבו נפגשות 2 פאות', ['משטח שטוח של הגוף', 'נקודת מפגש של מקצועות', 'האלכסון של הבסיס']],
  vertex: ['מה זה קודקוד?', 'נקודת מפגש של מקצועות', ['קו שבו נפגשות 2 פאות', 'משטח שטוח של הגוף', 'אמצע הבסיס']],
  base: ['מה זה בסיס?', 'הפאה שלפיה נותנים לגוף את שמו', ['תמיד הפאה שנמצאת למטה', 'כל פאה שהיא מלבן', 'המקצוע הארוך ביותר']],
  side: ['מה הן פאות צדדיות?', 'כל הפאות חוץ מהבסיסים', ['רק הפאות שרואים בציור', 'הבסיסים של הגוף', 'המקצועות המקווקווים']],
  dash: ['מה מסמן קו מקווקו בשרטוט של גוף?', 'מקצוע מוסתר', ['מקצוע שלא קיים', 'גובה הגוף', 'אלכסון']],
  round: ['אילו גופים אינם פאונים?', 'כדור, חרוט וגליל', ['תיבה, קובייה ומנסרה', 'פירמידה, חרוט ותיבה', 'מנסרה ופירמידה']],
};

function geoIsQuestion(cards, tag, word) {
  const [draw, name, why] = cards[geoFresh(Object.keys(cards), tag)];
  const no = `לא ${word}`;
  const answer = name || no;
  const others = [...new Set(Object.values(cards).map((c) => c[1]).filter((n) => n && n !== answer))];
  const wrong = shuffleInPlace(others).slice(0, name ? 2 : 3);
  if (name) wrong.push(no);
  return {
    q: `האם זו ${word}? אם כן — מה שמה המלא?`, svg: draw(), answer,
    options: shuffleInPlace([answer, ...wrong]).map((n) => ({ v: n, label: n, correct: n === answer })),
    hint: word === 'פירמידה' ? 'פירמידה: בסיס אחד שהוא מצולע, והפאות האחרות משולשים שנפגשים בקודקוד אחד.'
      : 'מנסרה: שני בסיסים שהם מצולעים זהים ומקבילים.',
    explain: `${answer} — ${why}`,
  };
}

function geoText4(q, right, wrong, hint) {
  return {
    q, svg: '', answer: right, wide: true, hint, explain: right,
    options: shuffleInPlace([right, ...wrong]).map((t) => ({ v: t, label: t, correct: t === right })),
  };
}

// length (front), height (side), width (depth) — labelled box
function geoBoxSVG(len, height, width) {
  return geoSolidSVG(geoBox(2.1, 1.3, 1.2), [
    { edge: [0, 1], text: len }, { edge: [0, 4], text: height }, { edge: [1, 2], text: width },
  ]);
}

function makeGeoProblem(type, finalWin) {
  return { ...GEO_MAKERS[type](), kind: 'geo', tries: 0, locked: false, finalWin };
}

// ---------- screen ----------
function renderGeo() {
  const p = problem;
  app.innerHTML = '';
  const view = el(`
    <div class="round geo-round">
      ${roundTopbar()}
      <div class="prompt-card">
        <p class="geo-q">${p.q}</p>
        <button class="btn btn--ghost hint-btn" id="hint-btn">💡 רמז</button>
      </div>
      <div class="shape-stage">${p.svg}</div>
      <div class="hint geo-hint" id="hint"></div>
      <div class="answers" id="answers"></div>
    </div>
  `);
  app.appendChild(view);
  view.querySelector('#hint-btn').onclick = (e) => {
    e.currentTarget.remove();
    view.querySelector('#hint').textContent = p.hint;
  };
  p.options.forEach((o) => {
    const b = el(`<button class="btn answer geo-answer" data-correct="${o.correct}">${o.label}</button>`);
    b.onclick = () => chooseGeo(o, b);
    view.querySelector('#answers').appendChild(b);
  });
  if (p.wide) view.querySelector('#answers').classList.add('geo-wide');
}

function chooseGeo(o, btn) {
  const p = problem;
  if (p.locked) return;
  const hint = document.getElementById('hint');
  if (o.correct) {
    btn.classList.add('correct');
    commitCorrect(p, btn);
    hint.textContent = p.tries === 0 ? 'כל הכבוד! ⭐⭐⭐' : 'יפה! ⭐';
    setTimeout(() => nextProblem(false), 900);
    return;
  }
  p.tries++;
  audio.wrong();
  btn.classList.add('wrong');
  setTimeout(() => btn.classList.remove('wrong'), 350);
  if (p.tries < 2) { hint.textContent = 'כמעט! עוד ניסיון אחד'; return; }
  const right = document.querySelector('.geo-answer[data-correct="true"]');
  if (right) right.classList.add('correct');
  hint.innerHTML = p.explain;
  commitWrongReveal(p);
  showContinue();
}
