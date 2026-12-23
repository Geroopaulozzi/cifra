// Cifr4 — diagramas isométricos animados para el deck de la defensa.
//
// Cada diagrama es un <figure class="iso"> con un <script type="application/json"> adentro
// (formato documentado en SKILL.md, sección "Diagramas isométricos"). El motor dibuja un SVG
// con bloques 3D, flechas, paquetes que viajan por las flechas y pasos que se avanzan con las
// mismas teclas que el deck (slides.js consulta window.IsoDiagrams antes de cambiar de slide).
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const U = 56;                                   // lado de una celda de la grilla, en px
  const C = U * Math.cos(Math.PI / 6);            // proyección isométrica
  const S = U / 2;
  const CHAR = 0.6;                               // ancho de un carácter monoespaciado, en em
  const GAP = 7;                                  // aire entre la punta de una flecha y el bloque
  const SPEED = 62;                              // px por segundo de un paquete
  const PAD = 40;
  const TINTA = {"blue":"#20486c","orange":"#6b3011","violet":"#4c3d76","green":"#2b431d","gray":"#453b32","pink":"#6a273a","yellow":"#5c460e"};

  // Temas: "light" (crema, estilo designed-to-scale) y "dark" (el de la interfaz de Cifr4, tokens de
  // FrontendOrquestacionAgentesAI/src/index.css). Se elige con data-theme en un ancestro de la figura.
  // Tonos: [tapa claro, tapa oscuro, lado claro, lado oscuro, borde (solo dark)]
  const THEMES = {
    light: {
      font: "'IBM Plex Mono', ui-monospace, monospace",
      ink: '#4a3222', paper: '#fffaf3', text: '#4a3222', icon: '#4a3222', line: '#4a3222', edge: null,
      pillEdge: '#4a3222', pillShadow: '#4a3222', packetEdge: '#4a3222', shade: ['#4a3222', 0.07],
      inner: ['#4a3222', 0.3], shadow: ['#6b5236', 0.24], grid: '#d8c9b5', glow: '#7c5cff', head: '#fffaf3',
      tones: {
    blue: ['#e3eefc', '#cadff8', '#b2cdf0', '#9dbde9'],
    violet: ['#ece6fe', '#dcd1fc', '#c8b8f6', '#b4a0f0'],
    green: ['#e2f2d7', '#d1e9c2', '#c3e1b2', '#b3d79f'],
    orange: ['#fee6cc', '#fcd4ad', '#f9c697', '#f3b47f'],
    pink: ['#fbe2e8', '#f6cbd5', '#efb4c2', '#e79daf'],
    yellow: ['#fdf2cc', '#fbe7a6', '#f6da88', '#efcb6a'],
    gray: ['#f3eee8', '#e6e0d8', '#d7cfc5', '#c8beb2'],
      },
      pills: { default: '#fffaf3', warn: '#fde7b0', ok: '#d9efcc', bad: '#f8d0d0', violet: '#e4dbff', blue: '#d6e6fa' },
      pillText: {},
      packets: { req: '#f6b27a', res: '#9fd28f', sig: '#b9a5ff', slow: '#f2c55c', bad: '#ef8f8f' },
      people: ['#f3b47f', '#b3d79f', '#b4a0f0', '#9dbde9', '#efcb6a'],
    },
    dark: {
      font: "'IBM Plex Mono', ui-monospace, monospace",
      ink: '#34373D', paper: '#17181B', text: '#EDEDEF', icon: '#A1A1AA', line: '#71717A', edge: true,
      pillEdge: '#34373D', pillShadow: '#000000', packetEdge: '#0B0C0E', shade: ['#000000', 0.22],
      inner: ['#FFFFFF', 0.08], shadow: ['#000000', 0.55], grid: '#1E2024', glow: '#5B8DEF', head: '#EDEDEF',
      tones: {
        blue: ['#24384f', '#202f42', '#1d2836', '#1a222d', '#3d6ca3'],
        violet: ['#37314e', '#2e2a41', '#272435', '#21202c', '#6c5ca0'],
        green: ['#1e3c25', '#1c3322', '#1a2a1f', '#18241d', '#2e773a'],
        orange: ['#493121', '#3c2a1f', '#31241d', '#281f1b', '#985a2f'],
        pink: ['#4a2d3f', '#3d2735', '#32222d', '#281e27', '#9c5079'],
        yellow: ['#42351a', '#362d1a', '#2d2619', '#252119', '#86641e'],
        gray: ['#36373b', '#2d2e32', '#26272b', '#212225', '#696970'],
      },
      // Píldoras como las insignias de la app: fondo tenue del color de estado y texto en ese color.
      pills: { default: '#17181B', warn: '#2a2414', ok: '#16271a', bad: '#2e1717', violet: '#231f33', blue: '#16222f' },
      pillText: { warn: '#D29922', ok: '#3FB950', bad: '#F85149', violet: '#A78BFA', blue: '#58A6FF' },
      packets: { req: '#58A6FF', res: '#3FB950', sig: '#A78BFA', slow: '#D29922', bad: '#F85149' },
      people: ['#58A6FF', '#3FB950', '#A78BFA', '#D29922', '#F0883E'],
    },
  };
  const PACKET_NAMES = { req: 'request', res: 'response', sig: 'signed message', slow: 'slow / queued', bad: 'rejected' };
  let T = THEMES.light, TONES = T.tones, INK = T.ink;

  // Íconos de línea en una caja de 24×24.
  const ICONS = {
    server: 'M4 4h16v6H4z M4 14h16v6H4z M7.5 7h.01 M7.5 17h.01 M11 7h5 M11 17h5',
    shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z M8.5 12l2.5 2.5 4.5-4.5',
    key: 'M3 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M10 12l9-9 M15 7l2.5 2.5 M17.5 4.5l2.5 2.5',
    lock: 'M5 11h14v10H5z M8 11V8a4 4 0 0 1 8 0v3 M12 15v2',
    cpu: 'M7 7h10v10H7z M10 10h4v4h-4z M10 3v4 M14 3v4 M10 17v4 M14 17v4 M3 10h4 M3 14h4 M17 10h4 M17 14h4',
    doc: 'M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6',
    chain: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    gear: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    globe: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M3 12h18 M12 3c3.5 3.5 3.5 14.5 0 18 M12 3c-3.5 3.5-3.5 14.5 0 18',
    user: 'M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M4 21c0-4 4-6 8-6s8 2 8 6',
    mail: 'M3 6h18v12H3z M3 6l9 7 9-7',
    entrada: 'M2 21h20 M4 21V4h16v17 M12 4v17 M9.5 11.5v2 M14.5 11.5v2',
    robot: 'M12 8V4 M10 4h4 M5 8h14v11H5z M2 13v3 M22 13v3 M9 13v2 M15 13v2',
    nodos: 'M4 4h4v4H4z M10 4h4v4h-4z M16 4h4v4h-4z M4 10h4v4H4z M10 10h4v4h-4z M16 10h4v4h-4z M4 16h4v4H4z M10 16h4v4h-4z M16 16h4v4h-4z',
    spark: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z M19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
    queue: 'M4 7h16 M4 12h16 M4 17h16',
    clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M12 7v5l3 2',
    db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    browser: 'M3 5h18v14H3z M3 9h18 M6 7h.01 M8.5 7h.01',
    chart: 'M4 20V4 M4 20h16 M8 16v-4 M12 16V8 M16 16v-6',
  };

  const P = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const toward = (p, q, d) => lerp(p, q, d / (dist(p, q) || 1));
  const f = p => `${+p[0].toFixed(2)},${+p[1].toFixed(2)}`;

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Polígono cerrado con esquinas redondeadas.
  function rounded(pts, r) {
    let d = '';
    pts.forEach((p, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
      const p1 = toward(p, a, Math.min(r, dist(p, a) / 2));
      const p2 = toward(p, b, Math.min(r, dist(p, b) / 2));
      d += `${i ? 'L' : 'M'}${f(p1)}Q${f(p)} ${f(p2)}`;
    });
    return d + 'Z';
  }

  // Polilínea abierta con codos redondeados.
  function polyline(pts, r = 18) {
    let d = `M${f(pts[0])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const p1 = toward(p, pts[i - 1], Math.min(r, dist(p, pts[i - 1]) / 2));
      const p2 = toward(p, pts[i + 1], Math.min(r, dist(p, pts[i + 1]) / 2));
      d += `L${f(p1)}Q${f(p)} ${f(p2)}`;
    }
    return d + `L${f(pts[pts.length - 1])}`;
  }

  // Menor t en (0, 1] donde el segmento a→b cruza el borde del polígono.
  function exitT(poly, a, b) {
    let best = 1;
    const r = [b[0] - a[0], b[1] - a[1]];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const s = [q[0] - p[0], q[1] - p[1]];
      const den = r[0] * s[1] - r[1] * s[0];
      if (Math.abs(den) < 1e-9) return;
      const t = ((p[0] - a[0]) * s[1] - (p[1] - a[1]) * s[0]) / den;
      const u = ((p[0] - a[0]) * r[1] - (p[1] - a[1]) * r[0]) / den;
      if (t > 1e-6 && t < best && u >= 0 && u <= 1) best = t;
    });
    return best;
  }

  let seq = 0;
  const diagrams = [];

  function build(fig) {
    const src = fig.querySelector('script[type="application/json"]');
    if (!src) return;
    let spec;
    try { spec = JSON.parse(src.textContent); } catch (e) {
      fig.textContent = `Diagrama con JSON inválido: ${e.message}`;
      return;
    }
    const id = `iso${++seq}`;
    T = THEMES[fig.closest('[data-theme]')?.dataset.theme] || THEMES.light;
    TONES = T.tones; INK = T.ink;
    const edge = t => (T.edge ? TONES[tone(t)][4] : INK);
    const B = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const grow = (x, y) => { B.x0 = Math.min(B.x0, x); B.y0 = Math.min(B.y0, y); B.x1 = Math.max(B.x1, x); B.y1 = Math.max(B.y1, y); };
    const growAll = pts => pts.forEach(p => grow(p[0], p[1]));

    const svg = el('svg', { class: 'iso-svg', preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': spec.title || 'Diagram' });
    const defs = el('defs', {}, svg);
    for (const [t, c] of Object.entries(TONES)) {
      const top = el('linearGradient', { id: `${id}-${t}-top`, x1: 0, y1: 0, x2: 0.35, y2: 1 }, defs);
      el('stop', { offset: 0, 'stop-color': c[0] }, top); el('stop', { offset: 1, 'stop-color': c[1] }, top);
      const side = el('linearGradient', { id: `${id}-${t}-side`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      el('stop', { offset: 0, 'stop-color': c[2] }, side); el('stop', { offset: 1, 'stop-color': c[3] }, side);
    }
    const blur = el('filter', { id: `${id}-blur`, x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 7 }, blur);
    const marker = el('marker', {
      id: `${id}-arrow`, viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 14, markerHeight: 14,
      markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse',
    }, defs);
    el('path', { d: 'M0.5,1 L9.5,5 L0.5,9 Z', fill: T.line, 'stroke-linejoin': 'round' }, marker);

    const gridG = el('g', {}, svg);
    const floor = el('g', {}, svg);
    const linksG = el('g', {}, svg);
    const packetsG = el('g', {}, svg);
    const ents = el('g', {}, svg);
    const over = el('g', {}, svg);

    const steppable = [];   // { node: Element, step }
    function tone(t) { return TONES[t] ? t : 'blue'; }
    const grad = (t, part) => `url(#${id}-${tone(t)}-${part})`;

    function stepGroup(parent, step, cls = '') {
      const g = el('g', { class: `iso-el ${cls}`.trim() }, parent);
      steppable.push({ node: g, step: step || 0 });
      return g;
    }

    function pill(g, x, y, text, toneName = 'default', fs = 15) {
      const h = fs * 1.85, w = text.length * fs * CHAR + fs * 1.4;
      el('rect', { x: x - w / 2, y: y - h / 2 + 3.5, width: w, height: h, rx: h / 2, fill: T.pillShadow }, g);
      el('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: h / 2, fill: T.pills[toneName] || T.paper, stroke: T.pillEdge, 'stroke-width': 2.2 }, g);
      const t = el('text', { x, y: y + 0.5, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': T.font, 'font-size': fs, 'font-weight': 700, fill: T.pillText[toneName] || T.text }, g);
      t.textContent = text;
      grow(x - w / 2, y - h / 2); grow(x + w / 2, y + h / 2 + 4);
    }

    function icon(g, name, cx, cy, size, color) {
      if (!ICONS[name]) return;
      const k = size / 24;
      el('path', {
        d: ICONS[name], transform: `translate(${cx - size / 2} ${cy - size / 2}) scale(${k})`,
        fill: 'none', stroke: color || T.icon, 'stroke-width': 2 / k * (size / 30), 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, g);
    }

    // Prisma rectangular isométrico con esquinas redondeadas.
    function block(g, x, y, w, d, h, t, z0 = 0, r = 9) {
      const bT = P(x - w / 2, y - d / 2, z0 + h), rT = P(x + w / 2, y - d / 2, z0 + h);
      const fT = P(x + w / 2, y + d / 2, z0 + h), lT = P(x - w / 2, y + d / 2, z0 + h);
      const rB = P(x + w / 2, y - d / 2, z0), fB = P(x + w / 2, y + d / 2, z0), lB = P(x - w / 2, y + d / 2, z0);
      const sil = [bT, rT, rB, fB, lB, lT];
      el('path', { d: rounded(sil, r), transform: 'translate(0 9)', fill: T.shadow[0], opacity: T.shadow[1], filter: `url(#${id}-blur)` }, g);
      el('path', { d: rounded(sil, r), fill: grad(t, 'side') }, g);
      el('path', { d: rounded([fT, rT, rB, fB], r), fill: T.shade[0], opacity: T.shade[1] }, g);
      el('path', { d: rounded([bT, rT, fT, lT], r), fill: grad(t, 'top'), stroke: T.inner[0], 'stroke-width': 1.3, 'stroke-opacity': T.inner[1] + 0.05 }, g);
      el('path', { d: `M${f(toward(fT, fB, r))}L${f(toward(fB, fT, r))}`, stroke: T.inner[0], 'stroke-width': 1.3, opacity: T.inner[1] }, g);
      el('path', { d: rounded(sil, r), fill: 'none', stroke: edge(t), 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, g);
      growAll(sil); grow(fB[0], fB[1] + 16);
      return { poly: sil, top: P(x, y, z0 + h), bottomY: fB[1], topY: bT[1] };
    }

    function highlight(g, x, y, w, d) {
      const [cx, cy] = P(x, y, 0);
      const rx = (w + d) * C * 0.62;
      el('ellipse', { class: 'iso-pulse', cx, cy, rx, ry: rx * 0.55, fill: T.glow, opacity: 0.28, filter: `url(#${id}-blur)` }, g);
    }

    function label(g, cx, cy, text, sub, s, maxW) {
      let fs = 22 * s;
      while (text.length * fs * CHAR > maxW && fs > 10) fs -= 0.5;
      const t = el('text', { x: cx, y: cy, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': T.font, 'font-size': fs, 'font-weight': 800, fill: T.text }, g);
      t.textContent = text;
      if (sub) {
        const st = el('text', { x: cx, y: cy + fs * 1.05, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': T.font, 'font-size': Math.max(11, fs * 0.64), 'font-weight': 500, fill: T.text, opacity: 0.7 }, g);
        st.textContent = sub;
      }
    }

    // ── Zonas del piso (cluster, namespace, nube) ──
    (spec.zones || []).forEach(z => {
      const g = stepGroup(floor, z.step);
      const [x0, y0, x1, y1] = z.area;
      const pts = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
      el('path', { d: rounded(pts, 22), fill: TONES[tone(z.tone || 'gray')][1], opacity: 0.55, stroke: T.line, 'stroke-width': 1.8, 'stroke-dasharray': '8 8', 'stroke-opacity': 0.55 }, g);
      growAll(pts);
      if (z.label) {
        const p = P(x0, y0);   // esquina de atrás (la de más arriba): es la que menos se tapa
        pill(g, p[0], p[1] - 24, z.label, 'default', 15);
      }
    });

    (spec.zonas || []).forEach(z => {
      const g = stepGroup(floor, 0);   // con entrada animada: aparece después de nodos y flechas
      const pts = z.pts.map(p => P(p[0], p[1]));
      el('path', { d: rounded(pts, 26), fill: z.color, 'fill-opacity': 0.1, stroke: z.color, 'stroke-width': 2.4, 'stroke-dasharray': '10 8', 'stroke-opacity': 0.8 }, g);
      growAll(pts);
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      const x = Math.max(...xs) - 16, y = z.abajo ? Math.max(...ys) + 40 : Math.min(...ys) - 16;
      const t = el('text', { x, y, 'text-anchor': 'end', 'font-family': "'IBM Plex Sans', system-ui, sans-serif", 'font-size': 36, 'font-weight': 700, fill: z.texto || z.color }, g);
      t.textContent = z.label;
      grow(x, y - 36); grow(x, y + 10);
    });

    // ── Nodos, de atrás hacia adelante ──
    const nodes = {};
    [...(spec.nodes || [])].sort((a, b) => (a.x + a.y) - (b.x + b.y)).forEach(n => {
      const s = n.size || 1;
      const kind = n.kind || 'block';
      const g = el('g', { 'data-nodo': n.id }, stepGroup(ents, n.step));
      const og = el('g', { 'data-nodo': n.id }, stepGroup(over, n.step));   // píldoras del nodo: arriba de todo, para que otro bloque no las tape
      const focus = n.focus || n.new;
      let shape, anchorZ;
      // Píldora del nombre debajo del nodo, o arriba con "labelPos": "above" si abajo choca con otro.
      const namePill = (cx, tam) => {
        const size = tam * (spec.letra || 1), mas = (size - tam) * 0.9;
        const y = n.labelPos === 'above' ? shape.topY - 24 - mas : shape.bottomY + 30 + mas;
        pill(og, cx + (n.labelDx || 0), y, n.label, 'default', size);
      };

      if (kind === 'db') {
        const r = 0.95 * s, h = 60 * s;
        if (focus) highlight(g, n.x, n.y, r * 2, r * 2);
        const [cx, ty] = P(n.x, n.y, h), by = P(n.x, n.y, 0)[1];
        const rx = r * C * 1.25, ry = rx * 0.577;
        el('ellipse', { cx, cy: by + 9, rx, ry, fill: T.shadow[0], opacity: T.shadow[1], filter: `url(#${id}-blur)` }, g);
        const body = `M${cx - rx},${ty} L${cx - rx},${by} A${rx} ${ry} 0 0 0 ${cx + rx},${by} L${cx + rx},${ty} Z`;
        el('path', { d: body, fill: grad(n.tone || 'violet', 'side'), stroke: edge(n.tone || 'violet'), 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, g);
        const my = (ty + by) / 2;
        [ty + (by - ty) / 3, ty + (by - ty) * 2 / 3].forEach(yy => el('path', { d: `M${cx - rx},${yy} A${rx} ${ry} 0 0 0 ${cx + rx},${yy}`, fill: 'none', stroke: T.inner[0], 'stroke-width': 1.4, opacity: T.inner[1] + 0.05 }, g));
        el('ellipse', { cx, cy: ty, rx, ry, fill: grad(n.tone || 'violet', 'top'), stroke: edge(n.tone || 'violet'), 'stroke-width': 2.6 }, g);
        const poly = [];
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2, yy = Math.sin(a) < 0 ? ty : by;
          poly.push([cx + rx * Math.cos(a), yy + ry * Math.sin(a)]);
        }
        growAll(poly);
        shape = { poly, top: [cx, ty], bottomY: by + ry, topY: ty - ry };
        icon(g, n.icon || 'db', cx, ty, 44 * s, TINTA[n.tone || 'violet']);
        if (n.label) label(g, cx, my + ry * 0.55, n.label, n.sub, s * 0.85, rx * 1.8);
        anchorZ = h / 2;
      } else if (kind === 'crowd') {
        const count = n.people || 9, cols = Math.ceil(Math.sqrt(count));
        const w = cols * 0.55 + 0.6, h = 12;
        shape = block(g, n.x, n.y, w, w, h, n.tone || 'gray', 0, 16);
        const people = [];
        for (let i = 0; i < count; i++) {
          const gx = n.x + ((i % cols) - (cols - 1) / 2) * 0.55 + ((i * 37) % 7 - 3) * 0.02;
          const gy = n.y + (Math.floor(i / cols) - (cols - 1) / 2) * 0.55;
          people.push([gx, gy, T.people[i % T.people.length]]);
        }
        people.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(([gx, gy, color]) => {
          const [sx, sy] = P(gx, gy, h);
          el('rect', { x: sx - 7, y: sy - 21, width: 14, height: 21, rx: 7, fill: color, stroke: T.packetEdge, 'stroke-width': 2 }, g);
          el('circle', { cx: sx, cy: sy - 28, r: 6.5, fill: T.head, stroke: T.packetEdge, 'stroke-width': 2 }, g);
          grow(sx, sy - 36);
        });
        if (n.label) namePill(shape.top[0], 22);
        anchorZ = h;
      } else if (kind === 'queue') {
        const along = n.axis === 'y' ? 'y' : 'x';
        const len = (n.length || 2.8) * s, wid = 1.05 * s, h = 26 * s;
        const [w, d] = along === 'x' ? [len, wid] : [wid, len];
        if (focus) highlight(g, n.x, n.y, w, d);
        shape = block(g, n.x, n.y, w, d, h, n.tone || 'yellow', 0, 8);
        const m = n.messages ?? 4;
        for (let i = 0; i < m; i++) {
          const off = (i - (m - 1) / 2) * (len / (m + 0.6));
          const [mx, my] = along === 'x' ? [n.x + off, n.y] : [n.x, n.y + off];
          block(g, mx, my, 0.36 * s, 0.36 * s, 15 * s, n.messageTone || 'orange', h, 5);
        }
        if (n.label) namePill(shape.top[0], 22);
        anchorZ = 23 * s;
      } else {
        const w = (n.w || 1.6) * s, d = (n.d || 1.6) * s, h = (n.h || 46) * s;
        if (focus) highlight(g, n.x, n.y, w, d);
        shape = block(g, n.x, n.y, w, d, h, n.tone || 'blue');
        const [cx, cy] = shape.top;
        const below = n.labelBelow || s < 0.8;
        icon(g, n.icon || 'server', cx, below || !n.label ? cy : cy - 17 * s, 45 * s, TINTA[n.tone || 'blue']);
        if (n.label && !below) label(g, cx, cy + 15 * s, n.label, n.sub, s, (w + d) * C * 0.62);
        if (n.label && below) namePill(cx, 22);
        anchorZ = h / 2;
      }
      if (n.tag) pill(og, shape.top[0], shape.topY - 24, n.tag, n.tagTone || 'violet', 15);
      nodes[n.id] = { ...shape, c: P(n.x, n.y, anchorZ), z: anchorZ };
    });

    // ── Flechas y paquetes ──
    const links = [];
    (spec.links || []).forEach(l => {
      const a = nodes[l.from], b = nodes[l.to];
      if (!a || !b) { console.warn(`[iso] flecha ${l.from} → ${l.to}: nodo inexistente`); return; }
      const z = (a.z + b.z) / 2;
      const pts = [a.c, ...(l.via || []).map(v => P(v[0], v[1], v[2] ?? z)), b.c];
      const n = pts.length;
      const t0 = exitT(a.poly, pts[0], pts[1]);
      const t1 = exitT(b.poly, pts[n - 1], pts[n - 2]);
      const fl0 = l.flow || 'req', punta0 = fl0 === 'res' || fl0 === 'both', punta1 = fl0 === 'req' || fl0 === 'both';
      const [p0, q0, p1, q1] = [pts[0], pts[1], pts[n - 1], pts[n - 2]];
      pts[0] = lerp(p0, q0, Math.max(0, t0 - (punta0 ? 2 : 6) / dist(p0, q0)));
      pts[n - 1] = lerp(p1, q1, Math.max(0, t1 - (punta1 ? 2 : 6) / dist(p1, q1)));

      const flow = l.flow || 'req';
      const fwd = flow === 'req' || flow === 'both';
      const back = flow === 'res' || flow === 'both';
      const g = el('g', { 'data-de': l.from, 'data-a': l.to }, stepGroup(linksG, l.step, spec.links.some(k => k.from === l.to && k.to === l.from && (k.step || 0) < (l.step || 0)) ? 'en-su-lugar' : ''));
      const d = polyline(pts);
      if (l.focus || l.new) el('path', { class: 'iso-pulse', d, fill: 'none', stroke: T.glow, 'stroke-width': 11, 'stroke-linecap': 'round', opacity: 0.3 }, g);
      el('path', {
        d, fill: 'none', stroke: T.line, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'stroke-dasharray': l.dashed ? '7 9' : null, opacity: l.muted ? 0.4 : 1,
        'marker-end': fwd ? `url(#${id}-arrow)` : null, 'marker-start': back ? `url(#${id}-arrow)` : null,
      }, g);
      growAll(pts);

      const segs = [];
      let total = 0;
      for (let i = 0; i < n - 1; i++) { const len = dist(pts[i], pts[i + 1]); segs.push([pts[i], pts[i + 1], total, len]); total += len; }
      const at = t => {
        const s = t * total;
        const seg = segs.find(x => s <= x[2] + x[3]) || segs[segs.length - 1];
        return lerp(seg[0], seg[1], (s - seg[2]) / (seg[3] || 1));
      };
      if (l.label) {
        const lg = stepGroup(over, l.step);
        const m = at(l.labelAt ?? 0.5);
        pill(lg, m[0], m[1], l.label, l.labelTone || 'default', 16);
      }

      const count = Math.max(2, Math.round(total / (l.flow === "both" ? 80 : 55)));
      const desfase = Math.random(), azar = () => desfase + (Math.random() - 0.5) * 0.5 / count;
      const dots = [];
      const pg = el('g', { class: 'iso-packets', 'data-de': l.from, 'data-a': l.to }, packetsG);
      const nrm = (() => { const p = segs[0]; const dx = p[1][0] - p[0][0], dy = p[1][1] - p[0][1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; })();
      const add = (kind, dir, phase, off) => {
        const dg = el('g', {}, pg);
        el('circle', { r: 6, fill: T.packets[kind] || T.packets.req, stroke: T.packetEdge, 'stroke-width': 1.8 }, dg);
        dots.push({ g: dg, dir, phase, off });
      };
      const kf = l.packet || 'req', kb = l.backPacket || 'res';
      const shift = flow === 'both' ? 4 : 0;
      for (let i = 0; i < count; i++) {
        if (fwd) add(kf, 1, i / count + azar(), shift);
        if (back) add(kb, -1, i / count + 0.5 / count + azar(), -shift);
      }
      [fwd && kf, back && kb].filter(Boolean).forEach(k => usedPackets.add(k));
      links.push({ d, spec: l, at, total, dots, pg, nrm, speed: SPEED * (l.speed || 1) * (0.8 + Math.random() * 0.4) });
    });

    (spec.fallas || []).forEach(x => {
      const g = stepGroup(x.nodo ? ents : linksG, x.paso);
      steppable[steppable.length - 1].hasta = x.paso;
      if (x.nodo) { el('path', { class: 'iso-falla', d: rounded(nodes[x.nodo].poly, 9), fill: '#d11f1f', 'fill-opacity': 0.65, stroke: '#a3121a', 'stroke-width': 4 }, g); return; }
      const l = links.find(k => x.flecha.includes(k.spec.from) && x.flecha.includes(k.spec.to));
      l.falla = x.paso;
      el('path', { class: 'iso-falla', d: l.d, fill: 'none', stroke: '#c4161c', 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    });

    // ── Píldoras sueltas ──
    (spec.pills || []).forEach(p => {
      const g = p.nodo ? el('g', { 'data-nodo': p.nodo }, stepGroup(over, p.step)) : stepGroup(over, p.step);
      steppable[steppable.length - 1].hasta = p.hasta;
      let x, y;
      if (typeof p.at === 'string' && nodes[p.at]) { x = nodes[p.at].top[0]; y = nodes[p.at].topY - 22; }
      else { [x, y] = P(p.at[0], p.at[1], p.at[2] || 0); }
      pill(g, x + (p.dx || 0), y + (p.dy || 0), p.text, p.tone || 'default', p.size || 16);
    });

    // ── Encuadre y grilla ──
    const vb = [B.x0 - PAD, B.y0 - PAD, B.x1 - B.x0 + 2 * PAD, B.y1 - B.y0 + 2 * PAD];
    const ANCHO_MIN = spec.encuadreMin ? 1850 : 0, ALTO_MIN = spec.encuadreMin ? 690 : 0;
    if (vb[2] < ANCHO_MIN) { vb[0] -= (ANCHO_MIN - vb[2]) / 2; vb[2] = ANCHO_MIN; }
    if (vb[3] < ALTO_MIN) { vb[1] -= (ALTO_MIN - vb[3]) / 2; vb[3] = ALTO_MIN; }
    svg.setAttribute('viewBox', vb.map(v => +v.toFixed(1)).join(' '));
    const pat = el('pattern', { id: `${id}-grid`, width: 2 * C, height: 2 * S, x: C, y: 0, patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: `M0,${S} L${C},0 L${2 * C},${S} L${C},${2 * S} Z`, fill: 'none', stroke: T.grid, 'stroke-width': 1 }, pat);
    const cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2, rr = Math.max(vb[2], vb[3]) * 0.6;
    const rg = el('radialGradient', { id: `${id}-fade`, gradientUnits: 'userSpaceOnUse', cx, cy, r: rr }, defs);
    [[0, 1], [0.45, 0.9], [0.8, 0.3], [1, 0]].forEach(([o, op]) => el('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': op }, rg));
    const mask = el('mask', { id: `${id}-mask`, maskUnits: 'userSpaceOnUse', x: vb[0] - 2000, y: vb[1] - 2000, width: vb[2] + 4000, height: vb[3] + 4000 }, defs);
    el('rect', { x: vb[0] - 2000, y: vb[1] - 2000, width: vb[2] + 4000, height: vb[3] + 4000, fill: `url(#${id}-fade)` }, mask);
    el('rect', { x: vb[0] - 2000, y: vb[1] - 2000, width: vb[2] + 4000, height: vb[3] + 4000, fill: `url(#${id}-grid)`, mask: `url(#${id}-mask)` }, gridG);

    const stage = document.createElement('div');
    stage.className = 'iso-stage';
    stage.appendChild(svg);
    fig.appendChild(stage);

    // ── Leyenda y explicación por paso ──
    const used = spec.legend === false ? [] : [...usedPackets];
    if (used.length) {
      const lg = document.createElement('div');
      lg.className = 'iso-legend';
      lg.innerHTML = used.map(k => `<span><i style="background:${T.packets[k]}"></i>${PACKET_NAMES[k]}</span>`).join('');
      stage.appendChild(lg);
    }
    const captions = (spec.captions || []).map(c => (typeof c === 'string' ? { text: c } : c));
    const cap = document.createElement('div');
    cap.className = 'iso-caption';
    if (captions.length) fig.appendChild(cap);   // columna a la derecha: no tapa el diagrama

    const max = Math.max(0, captions.length - 1, ...steppable.map(s => s.step), ...links.map(l => Math.max(l.spec.step || 0, ...(l.spec.active || [0]))));
    const dg = { fig, slide: fig.closest('.slide'), links, steppable, captions, cap, max, step: max, manual: spec.manual, packetsG };

    dg.set = (step, enter = false) => {
      dg.step = Math.max(0, Math.min(max, step));
      fig.dataset.paso = dg.step;
      let order = 0; const paso = Math.min(45, 700 / Math.max(1, steppable.length));
      [...steppable.filter(s => s.node.parentNode !== floor), ...steppable.filter(s => s.node.parentNode === floor)].forEach(s => {
        const show = s.step <= dg.step && (s.hasta === undefined || dg.step <= s.hasta);
        s.node.style.transitionDelay = enter && show ? `${Math.round((order++) * paso)}ms` : '0ms';
        s.node.classList.toggle('iso-hidden', !show);
      });
      links.forEach(l => {
        const on = (l.spec.step || 0) <= dg.step && (!l.spec.active || l.spec.active.includes(dg.step));
        l.pg.style.display = on ? '' : 'none';
        l.pg.classList.toggle('falla', l.falla === dg.step);
      });
      const espera = enter && order ? Math.round((order - 1) * paso + 550) : 0;
      packetsG.style.transition = `opacity .25s ${espera}ms`;
      packetsG.style.opacity = '1';
      const c = captions[dg.step];
      cap.classList.toggle('on', !!c);
      if (c) {
        const previo = spec.previo ? 1 : 0;
        const k = max > 0 && dg.step >= previo ? `<span class="k">Step ${dg.step + 1 - previo} / ${max + 1 - previo}</span>` : '';
        cap.innerHTML = `${k}${c.title ? `<b>${c.title}</b>` : ''}${c.text ? `<p>${c.text}</p>` : ''}`;
      }
    };
    dg.set(max);
    diagrams.push(dg);
  }

  const usedPackets = new Set();
  function buildAll() {
    document.querySelectorAll('figure.iso').forEach(fig => { usedPackets.clear(); build(fig); });
  }

  function tick(now) {
    diagrams.forEach(dg => {
      if (dg.slide && !dg.slide.classList.contains('active')) return;
      dg.links.forEach(l => {
        if (l.pg.style.display === 'none') return;
        const period = l.total / l.speed;
        l.dots.forEach(p => {
          let t = ((now / 1000) / period + p.phase) % 1;
          if (p.dir < 0) t = 1 - t;
          const [x, y] = l.at(t);
          const edge = Math.min(1, t * 10, (1 - t) * 10);
          p.g.setAttribute('transform', `translate(${(x + l.nrm[0] * p.off).toFixed(1)} ${(y + l.nrm[1] * p.off).toFixed(1)}) scale(${(0.4 + 0.6 * edge).toFixed(2)})`);
          p.g.setAttribute('opacity', edge.toFixed(2));
        });
      });
    });
    requestAnimationFrame(tick);
  }

  const inSlide = slide => diagrams.filter(d => d.slide === slide);

  window.IsoDiagrams = {
    // true si el diagrama consumió la tecla (avanzó o retrocedió un paso)
    next(slide) {
      const ds = inSlide(slide).filter(d => !d.manual && d.fig.getClientRects().length && d.step < d.max);
      ds.forEach(d => d.set(d.step + 1));
      return ds.length > 0;
    },
    prev(slide) {
      const ds = inSlide(slide).filter(d => !d.manual && d.fig.getClientRects().length && d.step > 0);
      ds.forEach(d => d.set(d.step - 1));
      return ds.length > 0;
    },
    enter(slide, atEnd = false) {
      inSlide(slide).forEach(d => {
        // El paso se fija ya (no en el próximo frame): si no, una flecha apretada enseguida ve el paso viejo
        // y salta de slide. Lo visual se aplica dos frames después para que se vea la entrada animada.
        d.step = atEnd && !d.manual ? d.max : 0;
        d.packetsG.style.transition = 'none'; d.packetsG.style.opacity = '0';
        d.steppable.forEach(s => { s.node.style.transitionDelay = '0ms'; s.node.classList.add('iso-hidden'); });
        requestAnimationFrame(() => requestAnimationFrame(() => d.set(d.step, true)));
      });
    },
    showAll() { diagrams.forEach(d => d.set(d.manual ? 0 : d.max)); },
    ir(slide, paso) { inSlide(slide).filter(d => d.manual).forEach(d => d.set(d.step === paso ? 0 : paso)); },
    salir(slide) { inSlide(slide).filter(d => d.manual).forEach(d => d.set(0)); },
    icons: ICONS,
  };

  buildAll();
  requestAnimationFrame(tick);
  window.addEventListener('beforeprint', () => window.IsoDiagrams.showAll());
})();
