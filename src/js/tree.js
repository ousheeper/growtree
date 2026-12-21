/**
 * 程序化生长树 —— 纯 SVG 生成器
 *
 * 关键设计：每个枝节点用「路径 + 种子」派生的独立随机数（path hashing），
 * 所以同一棵树在等级变化、剪枝、换配色时，未受影响的部分不会乱跳——
 * 这样才能真的"慢慢长大"，剪掉的枝也真的不会再长回来。
 */
(function () {
  'use strict';

  const W = 460;
  const H = 800;
  const GROUND = H - 170;

  const PALETTES = {
    cthulhu: {
      name: '克苏鲁',
      barkA: '#1d2a24',
      barkB: '#71604a',
      barkC: '#b9a174',
      leaf: ['#174b43', '#34715a', '#103b36', '#4f8765'],
      flower: ['#ee9a9c', '#d6b1d8', '#f9e7df', '#9b91cf'],
      fruit: ['#7b416f', '#a65d8a', '#512b52'],
      shroom: ['#eadfca', '#cbb99b'],
      crystal: ['#7cd6d0', '#91a6df'],
      heart: '#f1ce82',
      glow: '#78ba9e'
    },
    sakura: {
      name: '绯樱',
      barkA: '#3d3936',
      barkB: '#9d8e7f',
      barkC: '#e0cfbc',
      leaf: ['#356b52', '#5a9570', '#285646'],
      flower: ['#f3aaa8', '#ed7f90', '#fff0e8', '#f5b49f'],
      fruit: ['#d96176', '#ee8b96', '#ad425d'],
      shroom: ['#f3e6d2', '#d9c2a6'],
      crystal: ['#a8d9df', '#d8c5e8'],
      heart: '#ffe6a8',
      glow: '#ff9ec4'
    },
    ember: {
      name: '余烬',
      barkA: '#3b3028',
      barkB: '#9f8466',
      barkC: '#dcc29b',
      leaf: ['#5d442d', '#8f6738', '#423326', '#a9743d'],
      flower: ['#ffb46b', '#ff7a3d', '#ffd9a0', '#e85f2a'],
      fruit: ['#ff7a3d', '#e0552a', '#b8401f'],
      shroom: ['#efdcb8', '#d8bd91'],
      crystal: ['#ffd39a', '#ffb46b'],
      heart: '#ffe6b0',
      glow: '#ff8a3d'
    },
    void: {
      name: '虚空',
      barkA: '#292d3e',
      barkB: '#85869f',
      barkC: '#d1cee1',
      leaf: ['#34335c', '#51518b', '#242540', '#69669e'],
      flower: ['#b58cff', '#7fe0ff', '#ff9dc4', '#d0b8ff'],
      fruit: ['#7c5bff', '#9d7bff', '#4b3fa8'],
      shroom: ['#cfc9e8', '#b3a9d6'],
      crystal: ['#7fe0ff', '#b58cff'],
      heart: '#e9d6ff',
      glow: '#7c5bff'
    }
  };

  const SPECIES = {
    bloom: { cat: 'flower', weight: 3.2, minLevel: 1 },
    bell: { cat: 'flower', weight: 2.0, minLevel: 2 },
    eye: { cat: 'flower', weight: 0.55, minLevel: 6 },
    fruit: { cat: 'fruit', weight: 3.4, minLevel: 2 },
    mushroom: { cat: 'mushroom', weight: 2.1, minLevel: 3 },
    crystal: { cat: 'crystal', weight: 1.7, minLevel: 4 }
  };

  const CAT_MAX = { flower: 13, fruit: 9, mushroom: 7, crystal: 6 };

  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash32(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const r1 = (n) => Math.round(n * 10) / 10;

  /* ---------------- 构件 ---------------- */
  function leaf(x, y, rot, sc, color, op) {
    // 每片叶子由主叶面、偏暗的叶背和一条极淡的叶脉叠成。
    // 仍然只有一个坐标变换，所以原有飘动动画和生长动画不受影响。
    return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(rot)}) scale(${sc.toFixed(2)})"${op ? ` opacity="${op}"` : ''}>
      <path d="M0 0 C3.4 -5.3,8.6 -5.2,11.8 0 C8.5 5.1,3.2 4.7,0 0Z" fill="#071b17" opacity=".24" transform="translate(.7 .9)"/>
      <path class="leaf" d="M0 0 C3.1 -4.8,8.8 -5.1,12 0 C8.6 4.8,3.2 4.4,0 0Z" fill="${color}"/>
      <path d="M2.5 -.2 C5.2 -1.5,8.1 -1.3,10.6 -.1 C7.7 .9,5.1 .8,2.5 -.2Z" fill="#d8f2d7" opacity=".12"/>
      <path class="leaf-vein" d="M1.3 0 Q5.4 -1.1 10.6 -.1" fill="none" stroke="#ecf9e9" stroke-width=".42" stroke-linecap="round" opacity=".2"/>
    </g>`;
  }

  function bloom(x, y, sc, c1, c2, heart) {
    const g = [`<g transform="translate(${r1(x)} ${r1(y)}) scale(${sc.toFixed(2)})"><g class="fl">`];
    g.push(`<circle r="11" fill="${c1}" opacity=".13"/>`);
    for (let i = 0; i < 5; i++) {
      g.push(`<ellipse cx="0" cy="-5.1" rx="3.3" ry="5.3" fill="${c1}" transform="rotate(${i * 72})" opacity=".95"/>`);
    }
    for (let i = 0; i < 5; i++) {
      g.push(`<ellipse cx="0" cy="-3" rx="1.4" ry="2.5" fill="${c2}" transform="rotate(${i * 72 + 36})" opacity=".7"/>`);
    }
    g.push(`<circle r="1.7" fill="${heart}"/>`);
    g.push('</g></g>');
    return g.join('');
  }

  function bell(x, y, sc, c1, c2) {
    const g = [`<g transform="translate(${r1(x)} ${r1(y)}) scale(${sc.toFixed(2)})"><g class="fl">`];
    g.push(`<circle r="9" cy="4" fill="${c1}" opacity=".12"/>`);
    g.push(`<path d="M0 -12 q2.6 7 0.4 13" stroke="${c1}" stroke-width="1.2" fill="none" opacity=".6" stroke-linecap="round"/>`);
    const spots = [
      [-4.5, 1.5],
      [1.5, 5],
      [6, 0.5]
    ];
    for (const [bx, by] of spots) {
      g.push(`<path d="M${bx} ${by} c4.2 -2.2 6.4 2.6 2.2 6.4 c-4.2 3.2 -8.4 -1.2 -4.2 -6.4 Z" fill="${c1}" opacity=".95"/>`);
      g.push(`<path d="M${bx + 1} ${by + 2.6} c2.6 0.2 2.6 3 -0.2 3.8" stroke="${c2}" stroke-width=".7" fill="none" opacity=".75"/>`);
    }
    g.push('</g></g>');
    return g.join('');
  }

  function eye(x, y, sc, c1) {
    return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${sc.toFixed(2)})"><g class="fl eye">
      <ellipse rx="6.4" ry="3.9" fill="#f7f1e4"/>
      <circle r="2.7" fill="${c1}"/>
      <circle r="1" fill="#15111c"/>
      <circle cx="-0.9" cy="-0.9" r="0.7" fill="#fff" opacity=".9"/>
    </g></g>`;
  }

  function berry(x, y, sc, colors, stem) {
    const g = [`<g transform="translate(${r1(x)} ${r1(y)}) scale(${sc.toFixed(2)})"><g class="fl">`];
    g.push(`<path d="M0 -15 q1.4 6 -1.6 9" stroke="${stem}" stroke-width="1.1" fill="none" opacity=".45" stroke-linecap="round"/>`);
    const pts = [
      [-4.2, -3.4, 3.7],
      [3.8, -0.6, 3.2],
      [-0.6, -10.2, 2.8]
    ];
    for (const [dx, dy, r] of pts) {
      g.push(`<circle cx="${dx}" cy="${dy}" r="${r}" fill="${colors[0]}"/>`);
      g.push(`<circle cx="${dx - r * 0.34}" cy="${dy - r * 0.38}" r="${r * 0.32}" fill="#fff" opacity=".5"/>`);
    }
    g.push(`<circle cx="3.8" cy="-0.6" r="3.2" fill="${colors[2] || colors[0]}" opacity=".35"/>`);
    g.push('</g></g>');
    return g.join('');
  }

  function shroom(x, y, sc, colors, dot) {
    const g = [`<g transform="translate(${r1(x)} ${r1(y)}) scale(${sc.toFixed(2)})"><g class="fl">`];
    g.push(`<ellipse cx="0" cy="7" rx="8" ry="2.6" fill="${colors[0]}" opacity=".1"/>`);
    g.push(`<path d="M-1 7 V-2" stroke="${dot}" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`);
    g.push(`<path d="M-6.4 -2 C-6.4 -8.4, 6.4 -8.4, 6.4 -2 Z" fill="${colors[0]}"/>`);
    g.push(`<path d="M-6.4 -2 h12.8" stroke="${colors[1]}" stroke-width=".8" opacity=".5"/>`);
    g.push(`<circle cx="-2.6" cy="-4.6" r="1.2" fill="#fff" opacity=".55"/>`);
    g.push(`<circle cx="1.8" cy="-3.2" r=".9" fill="#fff" opacity=".45"/>`);
    g.push('</g></g>');
    return g.join('');
  }

  function crystal(x, y, sc, colors) {
    const g = [`<g transform="translate(${r1(x)} ${r1(y)}) scale(${sc.toFixed(2)})"><g class="fl">`];
    g.push(`<path d="M7 -2 L9.8 3 L7 9 L4.2 3 Z" fill="${colors[1]}" opacity=".5"/>`);
    g.push(`<path d="M-6.4 1 L-8.4 5 L-6.4 10 L-4.4 5 Z" fill="${colors[1]}" opacity=".4"/>`);
    g.push(`<path d="M0 -14 L4.8 -4 L0 9 L-4.8 -4 Z" fill="${colors[0]}" opacity=".88"/>`);
    g.push(`<path d="M0 -14 L4.8 -4 L0 9 Z" fill="#fff" opacity=".3"/>`);
    g.push('</g></g>');
    return g.join('');
  }

  function drawDeco(d, pal) {
    const s = d.species;
    const stem = d.hang
      ? `<path d="M${r1(d.hang.ax)},${r1(d.hang.ay)} Q${r1(d.hang.cx)},${r1(d.hang.cy)} ${r1(d.x)},${r1(d.y - d.sc * 4)}" fill="none" stroke="${pal.barkB}" stroke-width="1.1" opacity=".9" stroke-linecap="round"/>`
      : '';
    if (s === 'bloom') return stem + bloom(d.x, d.y, d.sc, d.c1, d.c2, pal.heart);
    if (s === 'bell') return stem + bell(d.x, d.y, d.sc, d.c1, d.c2);
    if (s === 'eye') return stem + eye(d.x, d.y, d.sc, d.c1);
    if (s === 'fruit') return stem + berry(d.x, d.y, d.sc, pal.fruit, pal.barkA);
    if (s === 'mushroom') return stem + shroom(d.x, d.y, d.sc, pal.shroom, pal.heart);
    return stem + crystal(d.x, d.y, d.sc, pal.crystal);
  }

  /* ---------------- 生成 ---------------- */
  function generate(p, level) {
    const params = Object.assign(
      {
        seed: 20261106,
        height: 0.55,
        spread: 0.3,
        irregular: 0.36,
        branches: 3,
        leafDensity: 0.8,
        decoRate: 0.62,
        sunPull: 0.8,
        sun: null,
        pruned: [],
        picked: [],
        species: { flower: true, fruit: true, mushroom: true, crystal: true },
        palette: 'cthulhu'
      },
      p || {}
    );
    const speciesCfg = Object.assign({ flower: true, fruit: true, mushroom: true, crystal: true }, params.species || {});
    const pal = PALETTES[params.palette] || PALETTES.cthulhu;
    const pruned = new Set(params.pruned || []);
    const picked = new Set(params.picked || []);
    const rndOf = (k) => mulberry32(hash32(params.seed + '|' + k));

    const lv = Math.max(1, level | 0);

    /* ---------- 生长阶段：种子 → 幼苗 → 小树 → 成树 ---------- */
    const STAGE_DEF = [
      { key: 'seed', minLv: 1, depth: 1, trunkK: 0.38, forks: 2, wK: 0.5, label: '种子' },
      { key: 'sprout', minLv: 2, depth: 2, trunkK: 0.52, forks: 2, wK: 0.62, label: '幼苗' },
      { key: 'sapling', minLv: 4, depth: 3, trunkK: 0.74, forks: 3, wK: 0.82, label: '小树' },
      { key: 'tree', minLv: 7, depth: 0, trunkK: 1, forks: 3, wK: 1, label: '成树' }
    ];
    let stage = STAGE_DEF[0];
    for (const st of STAGE_DEF) if (lv >= st.minLv) stage = st;
    const isSeed = stage.key === 'seed';

    const maxDepth = stage.depth || Math.max(4, Math.min(6, 4 + Math.floor((lv - 7) / 3)));
    // 10 级后，少数枝头会再冒一层新枝（长期生长）
    const extendChance = stage.depth ? 0 : Math.max(0, Math.min(0.4, (lv - 9) / 45));
    const forkStart = 1;
    const firstFork = stage.forks;
    // 早期阶段没有分层可加，用"每级长高"来体现生长
    const lvlBonus = stage.depth
      ? (lv - stage.minLv) * (stage.key === 'seed' ? 0 : stage.key === 'sprout' ? 16 : 18)
      : Math.min(9, lv * 0.8);
    const trunkLen = (44 + params.height * 30) * stage.trunkK + lvlBonus;
    const trunkW = (12 + params.height * 10) * stage.wK;

    const branches = [];
    const tips = [];
    const bx = W / 2;
    const by = GROUND + 4;

    /* ---------- 向光性 ----------
     * 关键：每根枝条"出生"时记下当时的太阳方向（sunTilt 冻结在 tiltMap 里），
     * 之后太阳再移动也不会改变它——只影响新长出来的枝。
     */
    const sunPull = params.sunPull == null ? 0.8 : Math.max(0, Math.min(1.2, params.sunPull));
    let sunTilt = 0; // 当前太阳角（只用于光照表现）
    if (typeof params.sunTilt === 'number') {
      // 推荐路径：渲染层直接算好"相对竖直方向的太阳角"（弧度），这里只做强度与夹紧
      sunTilt = Math.max(-0.3, Math.min(0.3, params.sunTilt * sunPull));
    } else if (params.sun && sunPull > 0) {
      const dx = params.sun.x - bx;
      const dy = params.sun.y - by;
      const dist = Math.hypot(dx, dy) || 1;
      let tilt = Math.atan2(dy, dx) + Math.PI / 2;
      tilt = (((tilt + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      tilt = Math.max(-1.1, Math.min(1.1, tilt));
      const near = Math.min(1, 0.3 + 260 / dist);
      // 太阳在树根下方时几乎不产生向光弯曲（光从地下来不合理）
      const above = dy < 0 ? 1 : Math.max(0, 1 - dy / 300);
      sunTilt = Math.max(-0.3, Math.min(0.3, tilt * sunPull * near * above));
    }

    const tiltMap = params.tiltMap || {};
    const newTilt = {};
    const tiltOf = (path) => {
      if (typeof newTilt[path] === 'number') return newTilt[path];
      const v = tiltMap[path];
      if (typeof v === 'number') return v;
      newTilt[path] = sunTilt;
      return sunTilt;
    };

    function grow(x, y, ang, len, w, d, path) {
      if (pruned.has(path)) return;
      // 这根枝条出生时的太阳方向（冻结）
      const nodeTilt = tiltOf(path);
      const targetDir = -Math.PI / 2 + nodeTilt;
      const R = rndOf('b' + path);
      const bend = (R() - 0.5) * params.irregular * len * (d < 2 ? 0.5 : 1.35);
      const ex = x + Math.cos(ang) * len;
      const ey = y + Math.sin(ang) * len;
      const mx = (x + ex) / 2 + Math.cos(ang + Math.PI / 2) * bend;
      const my = (y + ey) / 2 + Math.sin(ang + Math.PI / 2) * bend;
      branches.push({
        d: `M${r1(x)},${r1(y)} Q${r1(mx)},${r1(my)} ${r1(ex)},${r1(ey)}`,
        w: Math.max(0.6, w),
        depth: d,
        x,
        y,
        mx,
        my,
        ex,
        ey,
        path
      });

      const canExtend = d === maxDepth && hash32(params.seed + '|x|' + path) / 4294967296 < extendChance;
      if ((d >= maxDepth && !canExtend) || w < 1.05 || len < 8) {
        tips.push({ x: ex, y: ey, ang, depth: d, path });
        return;
      }

      if (d < forkStart) {
        grow(ex, ey, ang + (R() - 0.5) * 0.1 + (targetDir - ang) * 0.22, len * 0.82, w * 0.88, d + 1, path + '.0');
        return;
      }

      const n = d === forkStart ? firstFork : R() < 0.22 ? 2 : Math.max(2, Math.min(4, params.branches));
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2;
        let na = ang + t * params.spread * (0.8 + R() * 0.6) + (R() - 0.5) * params.irregular * 0.85;
        if (d === forkStart && Math.abs(t) < 0.2) na += (R() < 0.5 ? -1 : 1) * 0.3;
        const pull = 0.14 + 0.09 * (d / maxDepth);
        na = na * (1 - pull) + targetDir * pull;
        if (d > forkStart + 1 && R() < 0.09) na += (R() < 0.5 ? -1 : 1) * 0.6;
        const mid = Math.abs(t) < 0.2;
        const growK = d === forkStart ? 0.96 : mid ? 0.76 : 0.84;
        const sunK = 1 + 0.24 * Math.cos(na - targetDir) * sunPull;
        grow(ex, ey, na, len * (growK + R() * 0.08) * sunK, w * (0.64 + R() * 0.1), d + 1, path + '.' + i);
      }
    }

    const rootTilt = tiltOf('r');
    grow(bx, by, -Math.PI / 2 + rootTilt * 0.55 + (rndOf('root')() - 0.5) * 0.16, trunkLen, trunkW, 0, 'r');

    // 根须
    const roots = [];
    const RR = rndOf('roots');
    const rootK = stage.key === 'seed' ? 0 : stage.key === 'sprout' ? 0.45 : stage.key === 'sapling' ? 0.75 : 1;
    for (let i = 0; i < 7 && rootK > 0; i++) {
      const t = i / 6 - 0.5;
      const ex = bx + t * (78 + RR() * 36) * rootK;
      const ey = by + 12 + Math.abs(t) * 10 + RR() * 8;
      roots.push({
        d: `M${r1(bx + t * 14 * rootK)},${r1(by)} Q${r1(bx + t * 48 * rootK)},${r1(by + (16 + RR() * 10) * rootK)} ${r1(ex)},${r1(ey)}`,
        w: 3.2 - Math.abs(t) * 2.2
      });
    }

    /* ---------- 叶：分前后两层 ---------- */
    const backLeaves = [];
    const frontLeaves = [];
    const darkLeaf = pal.leaf[2] || pal.leaf[0];
    const leafColors = pal.leaf;

    const addLeaves = (tip, R, n, back, spreadR) => {
      for (let i = 0; i < n; i++) {
        const a = (R() - 0.5) * 200 - 20;
        const sc = (back ? 0.6 : 0.78) + R() * 0.95;
        const item = {
          x: tip.x + (R() - 0.5) * (spreadR || 8),
          y: tip.y + (R() - 0.5) * (spreadR || 8),
          rot: a,
          sc,
          c: back ? darkLeaf : leafColors[(R() * leafColors.length) | 0],
          op: back ? 0.82 : 1,
          delay: (R() * 5).toFixed(2)
        };
        (back ? backLeaves : frontLeaves).push(item);
      }
    };

    for (const t of tips) {
      const R = rndOf('l' + t.path);
      const lightBias = 1 + 0.5 * sunPull * Math.cos(t.ang - (-Math.PI / 2 + tiltOf(t.path)));
      const n = Math.max(1, Math.round(params.leafDensity * (3.8 + R() * 3.4) * lightBias));
      const nb = Math.round(n * 0.34);
      addLeaves(t, R, nb, true);
      addLeaves(t, R, n - nb, false);
    }

    // 种子阶段：顶端两片子叶，像刚破土的芽
    if (isSeed && tips.length) {
      const t = tips[0];
      for (let i = 0; i < 2; i++) {
        frontLeaves.push({
          x: t.x + (i ? 8 : -8),
          y: t.y - 4 - i * 1.5,
          rot: i ? 34 : -34,
          sc: 1.45,
          c: leafColors[i % leafColors.length],
          delay: (i * 0.5).toFixed(2)
        });
      }
    }

    // 枝干中段（只在前层，避免背面太乱）
    for (const b of branches) {
      if (b.depth < maxDepth - 3) continue;
      const R = rndOf('m' + b.path);
      const ang = (Math.atan2(b.ey - b.y, b.ex - b.x) * 180) / Math.PI;
      const k = b.depth >= maxDepth - 1 ? 3 : 2;
      for (let i = 0; i < k; i++) {
        const t = 0.42 + R() * 0.5;
        frontLeaves.push({
          x: b.x + (b.ex - b.x) * t + (R() - 0.5) * 6,
          y: b.y + (b.ey - b.y) * t + (R() - 0.5) * 6,
          rot: ang + (R() - 0.5) * 130,
          sc: 0.55 + R() * 0.6,
          c: leafColors[(R() * leafColors.length) | 0],
          delay: (R() * 5).toFixed(2)
        });
      }
    }

    const trim = (arr, max) => (arr.length > max ? arr.filter((_, i) => i % Math.ceil(arr.length / max) === 0) : arr);
    const backPicked = trim(backLeaves, 190);
    const frontPicked = trim(frontLeaves, 400);

    /* ---------- 挂果 ---------- */
    // 种子和幼苗不挂果：刚破土就开花不符合常理
    const allowed = lv < 4 ? [] : Object.keys(SPECIES).filter((k) => speciesCfg[SPECIES[k].cat] !== false && lv >= SPECIES[k].minLevel);
    const catCount = { flower: 0, fruit: 0, mushroom: 0, crystal: 0 };
    const decos = [];
    const maxTotal = Math.round((6 + Math.min(17, lv * 1.45)) * (0.45 + params.decoRate));
    const perTip = Math.min(0.8, maxTotal / Math.max(1, tips.length));

    // 按"大枝"分配物种：大枝按枝头数量从多到少排序后轮换，保证四类都能出现
    const majorOf = (path) => path.split('.').slice(0, 3).join('.');
    const majorCount = new Map();
    for (const t of tips) {
      const m = majorOf(t.path);
      majorCount.set(m, (majorCount.get(m) || 0) + 1);
    }
    const catSpecies = { flower: [], fruit: [], mushroom: [], crystal: [] };
    for (const k of allowed) catSpecies[SPECIES[k].cat].push(k);
    const cats = Object.keys(catSpecies).filter((c) => catSpecies[c].length);

    const majorList = Array.from(majorCount.keys()).sort((a, b) => majorCount.get(b) - majorCount.get(a));
    const majorCat = new Map();
    if (cats.length) {
      let idx = hash32(params.seed + '|rot') % cats.length;
      for (const m of majorList) {
        majorCat.set(m, cats[idx % cats.length]);
        idx += 1;
      }
    }

    // 垂枝只挑树冠下半缘的枝头，否则会被叶子挡住看不见
    const tipYs = tips.map((t) => t.y).sort((a, b) => a - b);
    const lowHalfY = tipYs.length ? tipYs[Math.floor(tipYs.length * 0.55)] : GROUND;

    function pickSpecies(R) {
      const pool = [];
      for (const k of allowed) {
        const times = Math.max(1, Math.round(SPECIES[k].weight * 10));
        for (let i = 0; i < times; i++) pool.push(k);
      }
      if (!pool.length) return null;
      return pool[(R() * pool.length) | 0];
    }

    let hangCount = 0;
    for (const t of tips) {
      if (picked.has(t.path)) continue;
      const major = majorOf(t.path);
      const SR = rndOf('d' + t.path);
      const hh = hash32(params.seed + '|d|' + t.path);
      const hintCat = majorCat.get(major) || null;
      const rollA = (hh & 0xffff) / 65536; // 是否换一种
      const rollB = ((hh >>> 16) & 0xffff) / 65536; // 密度
      const rollC = SR(); // 颜色
      const rollD = SR(); // 尺寸
      if (rollB > perTip) continue;

      let sp = null;
      if (rollA < 0.72 && hintCat) {
        const poolC = catSpecies[hintCat];
        sp = poolC.length ? poolC[(SR() * poolC.length) | 0] : null;
      }
      if (!sp || !allowed.includes(sp)) sp = pickSpecies(SR);
      if (!sp) continue;

      catCount[SPECIES[sp].cat] += 1;
      const ci = (rollC * pal.flower.length) | 0;

      // 垂枝：有一部分不挂在枝头，而是从枝头垂下来
      const hangChance = { fruit: 0.8, bell: 0.85, bloom: 0.5 }[sp] || 0;
      const hangRoll = SR();
      // 至少保证一颗垂枝，否则低等级时可能一颗都看不到
      const inLow = t.y > lowHalfY && t.y < GROUND - 70;
      const inX = t.x > 26 && t.x < W - 26; // 太靠边的会被画布裁掉
      // 至少保证两颗垂枝（低等级、枝头少的时候也能看见），否则全挂在枝头看不出「垂」的效果
      const forceHang = hangCount < 2 && hangChance > 0 && t.y < GROUND - 90 && inX;
      const canHang = hangChance > 0 && inX && t.y < GROUND - 70 && ((hangRoll < hangChance && inLow) || forceHang);
      if (canHang) hangCount += 1;
      const hangLen = canHang ? 22 + SR() * 20 : 0;
      const sway = canHang ? (SR() - 0.5) * 9 : 0;
      const hx = t.x + sway * 1.15;
      const hy = t.y + hangLen;

      decos.push({
        species: sp,
        id: t.path,
        x: canHang ? hx : t.x,
        y: canHang ? hy : t.y,
        sc: (canHang ? 1.02 : 0.82) + rollD * 0.42,
        c1: sp === 'eye' ? pal.flower[0] : pal.flower[ci],
        c2: pal.flower[(ci + 1) % pal.flower.length],
        delay: (rollD * 4).toFixed(2),
        hang: canHang
          ? { ax: t.x, ay: t.y, len: hangLen, cx: t.x + sway * 0.45, cy: t.y + hangLen * 0.62 }
          : null
      });
    }

    /* ---------- 自适应缩放 ---------- */
    const allLeaves = backPicked.concat(frontPicked);
    const xs = tips.map((t) => t.x).concat(allLeaves.map((l) => l.x));
    const ys = tips.map((t) => t.y).concat(allLeaves.map((l) => l.y));
    const minX = Math.min.apply(null, xs) - 26; // 叶片会向四周伸出约 20，留够余量
    const maxX = Math.max.apply(null, xs) + 26;
    const minY = Math.min.apply(null, ys) - 20;
    const up = (GROUND + 4 - 14) / Math.max(1, GROUND + 4 - minY);
    const sLeft = (bx - 8) / Math.max(1, bx - minX);
    const sRight = (W - 8 - bx) / Math.max(1, maxX - bx);
    const scale = Math.max(0.55, Math.min(1.18, up, sLeft, sRight));
    const px = r1(bx);
    const py = r1(GROUND + 4);
    const frame = `translate(${px} ${py}) scale(${scale.toFixed(3)}) translate(${-px} ${-py})`;

    branches.sort((a, b) => a.depth - b.depth);

    // 光照方向只跟"现在的太阳"走：明暗会随太阳变，但枝干形状不会
    const lightDir = -Math.PI / 2 + sunTilt;
    const lx = Math.cos(lightDir) * 1.5;
    const ly = Math.sin(lightDir) * 1.5;
    const barkMaskPaths = branches
      .filter((b) => b.depth <= 4 && b.w >= 2.4)
      .map((b) => `<path d="${b.d}" stroke-width="${b.w.toFixed(2)}"/>`)
      .join('');
    const barkSeed = 7 + (hash32(params.seed + '|bark-noiseseed') % 241);

    const out = [];
    out.push(`<defs>
      <linearGradient id="gt-bark" x1="0" y1="1" x2="0.15" y2="0">
        <stop offset="0" stop-color="${pal.barkA}"/>
        <stop offset="0.26" stop-color="${pal.barkB}"/>
        <stop offset="0.7" stop-color="${pal.barkC}"/>
        <stop offset="1" stop-color="${pal.barkB}"/>
      </linearGradient>
      <radialGradient id="gt-ground">
        <stop offset="0" stop-color="#000" stop-opacity=".66"/>
        <stop offset=".52" stop-color="#000" stop-opacity=".28"/>
        <stop offset="1" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="gt-sun">
        <stop offset="0" stop-color="#ffe3a8" stop-opacity=".13"/>
        <stop offset=".38" stop-color="#ffd48a" stop-opacity=".055"/>
        <stop offset="1" stop-color="#ffc879" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="gt-halo">
        <stop offset=".58" stop-color="#a6dbc3" stop-opacity="0"/>
        <stop offset=".76" stop-color="#8cc8ae" stop-opacity=".035"/>
        <stop offset=".86" stop-color="#d8c58f" stop-opacity=".11"/>
        <stop offset=".91" stop-color="#7dbfa5" stop-opacity=".035"/>
        <stop offset="1" stop-color="#7dbfa5" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gt-pot" x1="0.08" y1="0" x2="0.92" y2="1">
        <stop offset="0" stop-color="#52776b"/>
        <stop offset=".28" stop-color="#31564d"/>
        <stop offset=".68" stop-color="#173a33"/>
        <stop offset="1" stop-color="#071d19"/>
      </linearGradient>
      <linearGradient id="gt-pot-rim" x1="0" y1="0" x2="1" y2=".8">
        <stop offset="0" stop-color="#8eb0a0"/>
        <stop offset=".38" stop-color="#486f61"/>
        <stop offset=".72" stop-color="#254b41"/>
        <stop offset="1" stop-color="#6d8f7e"/>
      </linearGradient>
      <radialGradient id="gt-soil" cx="48%" cy="38%" r="68%">
        <stop offset="0" stop-color="#5f5c43"/>
        <stop offset=".64" stop-color="#302f26"/>
        <stop offset="1" stop-color="#131a16"/>
      </radialGradient>
      <linearGradient id="gt-moss" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#91b778"/>
        <stop offset=".55" stop-color="#567f58"/>
        <stop offset="1" stop-color="#2e5141"/>
      </linearGradient>
      <filter id="gt-bark-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".19 .018" numOctaves="3" seed="${barkSeed}" result="noise"/>
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.035  0 0 0 0 0.070  0 0 0 0 0.052  0 0 0 .72 0"/>
      </filter>
      <mask id="gt-bark-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
        <g fill="none" stroke="#fff" stroke-linecap="round">${barkMaskPaths}</g>
      </mask>
    </defs>`);

    if (params.sun) {
      out.push(`<circle cx="${r1(params.sun.x)}" cy="${r1(params.sun.y)}" r="250" fill="url(#gt-sun)"/>`);
    }

    const haloY = Math.max(minY + 74, (minY + GROUND) * 0.5 - 18);
    const haloR = Math.min(166, Math.max(108, (GROUND - haloY) * 0.92));

    out.push(`<g class="tree-frame" transform="${frame}">`);

    // 月轮只画一圈很淡的光，不铺底，所以仍然适合透明桌面。
    out.push(`<g class="moon-halo" transform="translate(${bx} ${r1(haloY)})" opacity=".74">
      <circle r="${r1(haloR)}" fill="url(#gt-halo)"/>
      <circle r="${r1(haloR * 0.78)}" fill="none" stroke="#cde6d7" stroke-opacity=".075" stroke-width=".75"/>
      <path d="M${r1(-haloR * 1.08)} 18 C${r1(-haloR * 0.36)} ${r1(-haloR * 1.05)}, ${r1(haloR * 0.42)} ${r1(haloR * .94)}, ${r1(haloR * 1.07)} -22"
            fill="none" stroke="#e3c17d" stroke-opacity=".14" stroke-width=".7" stroke-dasharray="1 7" stroke-linecap="round"/>
      <circle cx="${r1(-haloR * .74)}" cy="${r1(-haloR * .48)}" r="1.8" fill="#f0d7a2" opacity=".58"/>
      <circle cx="${r1(haloR * .78)}" cy="${r1(-haloR * .31)}" r="1.2" fill="#bfe1d0" opacity=".46"/>
      <circle cx="${r1(haloR * .58)}" cy="${r1(-haloR * .76)}" r=".9" fill="#edf4e8" opacity=".4"/>
    </g>`);

    // 地面与台座投影
    out.push(`<g class="ground-mist">
      <ellipse cx="${bx}" cy="${GROUND + 46}" rx="132" ry="29" fill="url(#gt-ground)"/>
      <ellipse cx="${bx}" cy="${GROUND + 28}" rx="108" ry="21" fill="#061411" opacity=".55"/>
      <ellipse cx="${r1(bx + 8)}" cy="${GROUND + 40}" rx="158" ry="31" fill="${pal.glow}" opacity=".035"/>
    </g>`);

    // 青釉石盆，外壁用一圈压边和不对称釉光表现体积。
    const potTop = GROUND + 8;
    const potK = stage.key === 'seed' ? 0.52 : stage.key === 'sprout' ? 0.68 : stage.key === 'sapling' ? 0.86 : 1;
    out.push(`<g class="pot" transform="translate(${bx} ${potTop}) scale(${potK}) translate(${-bx} ${-potTop})">
      <ellipse cx="${bx}" cy="${potTop + 27}" rx="74" ry="17" fill="#020b09" opacity=".74"/>
      <path d="M${bx - 42} ${potTop + 49} Q${bx} ${potTop + 62} ${bx + 42} ${potTop + 49} L${bx + 37} ${potTop + 59} Q${bx} ${potTop + 66} ${bx - 37} ${potTop + 59}Z"
            fill="#102e28" stroke="#547b6b" stroke-opacity=".36" stroke-width="1"/>
      <path d="M${bx - 61} ${potTop + 2} C${bx - 54} ${potTop + 40}, ${bx - 39} ${potTop + 58}, ${bx - 20} ${potTop + 62}
               Q${bx} ${potTop + 68} ${bx + 20} ${potTop + 62} C${bx + 39} ${potTop + 58}, ${bx + 54} ${potTop + 40}, ${bx + 61} ${potTop + 2}Z"
            fill="url(#gt-pot)" stroke="#061713" stroke-width="1.5"/>
      <path class="pot-glaze" d="M${bx - 52} ${potTop + 12} C${bx - 44} ${potTop + 41}, ${bx - 32} ${potTop + 52}, ${bx - 16} ${potTop + 56}"
            fill="none" stroke="#c9e1d2" stroke-opacity=".24" stroke-width="3.2" stroke-linecap="round"/>
      <path class="pot-glaze" d="M${bx + 47} ${potTop + 27} Q${bx + 39} ${potTop + 48} ${bx + 22} ${potTop + 58}"
            fill="none" stroke="#020e0c" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>
      <path d="M${bx - 58} ${potTop + 5} Q${bx} ${potTop + 24} ${bx + 58} ${potTop + 5}" fill="none" stroke="#d9b77d" stroke-opacity=".34" stroke-width=".9"/>
      <path d="M${bx - 2} ${potTop + 38} q-9 -6 -12 1 q7 8 12 0 q5 8 13 0 q-4 -7 -13 -1Z" fill="none" stroke="#d8b980" stroke-opacity=".3" stroke-width="1" stroke-linejoin="round"/>
      <ellipse cx="${bx}" cy="${potTop}" rx="62" ry="14.5" fill="url(#gt-pot-rim)" stroke="#d9bd89" stroke-opacity=".44" stroke-width="1.2"/>
      <ellipse cx="${bx}" cy="${potTop - 1.6}" rx="54.5" ry="10.8" fill="url(#gt-soil)" stroke="#a1b397" stroke-opacity=".17" stroke-width=".8"/>
      <path class="moss-tuft" d="M${bx - 45} ${potTop - 3} q8 -9 17 -2 q8 -9 18 -2 q7 -8 15 -1 q8 -7 16 2 q5 3 -1 6 q-32 7 -63 1 q-6 -2 -2 -4Z" fill="url(#gt-moss)" opacity=".69"/>
      <g fill="#d0c3a2" opacity=".44"><ellipse cx="${bx - 32}" cy="${potTop + 1}" rx="4.2" ry="2.2"/><ellipse cx="${bx + 28}" cy="${potTop + 3}" rx="3.4" ry="1.8"/><ellipse cx="${bx + 6}" cy="${potTop + 4}" rx="2.3" ry="1.2"/></g>
    </g>`);

    out.push(`<g class="tree-root">`);

    // 背层叶（在枝干之后面）
    out.push(`<g class="leaves back">`);
    for (const l of backPicked) {
      out.push(`<g class="lvg still" data-lx="${r1(l.x)}" data-ly="${r1(l.y)}">${leaf(l.x, l.y, l.rot, l.sc, l.c, l.op)}</g>`);
    }
    out.push(`</g>`);

    // 根须
    out.push(`<g stroke="url(#gt-bark)" stroke-linecap="round" fill="none" opacity=".72">`);
    for (const r of roots) out.push(`<path d="${r.d}" stroke-width="${r.w.toFixed(2)}"/>`);
    out.push(`</g>`);

    // 背光侧暗边
    out.push(`<g class="layer-shadow" fill="none" stroke="#0f0a16" stroke-opacity=".62" stroke-linecap="round" transform="translate(${r1(-lx)} ${r1(-ly)})">`);
    for (const b of branches) out.push(`<path data-path="${b.path}" d="${b.d}" stroke-width="${(b.w + (b.depth <= 3 ? 2.4 : 1.4)).toFixed(2)}"/>`);
    out.push(`</g>`);

    // 枝干
    out.push(`<g class="layer-branch" fill="none" stroke-linecap="round">`);
    for (const b of branches) {
      const cls = b.depth <= 5 ? 'br draw' : 'br';
      const stroke = b.depth >= 3 ? pal.barkB : 'url(#gt-bark)';
      const op = b.depth >= 3 ? 0.8 : 0.84 + b.depth * 0.018;
      out.push(
        `<path class="${cls}" data-path="${b.path}" d="${b.d}" stroke="${stroke}" stroke-width="${b.w.toFixed(2)}" opacity="${op.toFixed(2)}"/>`
      );
    }
    out.push(`</g>`);

    // 一层极淡的程序化木纤维纹理，用枝干自身作为遮罩，不会糊到叶子和花上。
    out.push(`<g class="layer-cortex" mask="url(#gt-bark-mask)">
      <rect x="0" y="0" width="${W}" height="${H}" fill="transparent" filter="url(#gt-bark-grain)" opacity=".52"/>
    </g>`);

    // 宽而柔的受光面：沿主枝向光侧铺一层暖色，不再只靠一根白线表现圆柱体积。
    out.push(`<g class="layer-lit" fill="none" stroke="${pal.barkC}" stroke-opacity=".46" stroke-linecap="round" transform="translate(${r1(lx * 0.56)} ${r1(ly * 0.56)})">`);
    for (const b of branches) {
      if (b.depth > 2 || b.w < 2.1) continue;
      out.push(`<path data-path="${b.path}" d="${b.d}" stroke-width="${(b.w * 0.48).toFixed(2)}"/>`);
    }
    out.push(`</g>`);

    // 树皮纤维：两股方向略错开的断续沟纹，长度与粗细由枝条自己的稳定哈希决定。
    // 用树体坐标系绘制，不引入图片、滤镜或额外异步资源。
    out.push(`<g class="layer-fissure" fill="none" stroke-linecap="round">`);
    for (const b of branches) {
      if (b.depth > 4 || b.w < 2.4) continue;
      const bh = hash32(params.seed + '|bark|' + b.path);
      const warm = (bh & 1) === 0;
      const ox = warm ? -lx * 0.78 : lx * 0.88;
      const oy = warm ? -ly * 0.78 : ly * 0.88;
      const branchDx = b.ex - b.x;
      const branchDy = b.ey - b.y;
      const branchLen = Math.hypot(branchDx, branchDy) || 1;
      const nx = -branchDy / branchLen;
      const ny = branchDx / branchLen;
      const dashA = (2.6 + ((bh >>> 3) % 5) * 0.72).toFixed(1);
      const dashB = (5.4 + ((bh >>> 9) % 8) * 0.86).toFixed(1);
      const grooveW = Math.max(0.48, Math.min(2.1, b.w * (0.105 + ((bh >>> 17) % 4) * 0.018)));
      out.push(`<path d="${b.d}" stroke="${warm ? pal.barkA : '#faf0d6'}" stroke-width="${grooveW.toFixed(2)}" stroke-dasharray="${dashA} ${dashB}" stroke-dashoffset="-${(bh >>> 22) % 17}" opacity="${warm ? '.42' : '.2'}" transform="translate(${r1(ox)} ${r1(oy)})"/>`);
      // 粗枝上再排几股纵向木纹。位置沿枝条法线分布，始终落在枝干轮廓内部。
      if (b.w > 3.1) {
        const grainCount = b.depth === 0 ? 6 : b.depth === 1 ? 5 : b.depth === 2 ? 4 : 2;
        for (let gi = 0; gi < grainCount; gi++) {
          const spread = grainCount === 1 ? 0 : gi / (grainCount - 1) - 0.5;
          const lateral = spread * b.w * 0.54;
          const gh = hash32(bh + '|grain|' + gi);
          const isRidge = gi % 3 === 0;
          const grainW = Math.max(isRidge ? .82 : 1.02, Math.min(2.1, b.w * (isRidge ? .105 : .085)));
          const grainDash = isRidge ? 'none' : `${4 + gh % 7} ${9 + (gh >>> 4) % 9}`;
          out.push(`<path d="${b.d}" fill="none" stroke="${isRidge ? pal.barkC : '#172820'}" stroke-width="${grainW.toFixed(2)}" stroke-dasharray="${grainDash}" stroke-dashoffset="-${(gh >>> 7) % 17}" stroke-linecap="round" opacity="${isRidge ? '.38' : '.47'}" transform="translate(${r1(nx * lateral)} ${r1(ny * lateral)})"/>`);
        }
      }
      if (b.depth <= 2 && b.w > 6) {
        const fineDash = (3.8 + ((bh >>> 13) % 4)).toFixed(1);
        const fineGap = (7.2 + ((bh >>> 19) % 7)).toFixed(1);
        out.push(`<path d="${b.d}" stroke="${pal.barkA}" stroke-width="${Math.max(.55, b.w * .075).toFixed(2)}" stroke-dasharray="${fineDash} ${fineGap}" stroke-dashoffset="-${(bh >>> 25) % 13}" opacity=".34" transform="translate(${r1(-lx * .24)} ${r1(-ly * .24)})"/>`);
      }
    }
    out.push(`</g>`);

    // 树结只落在粗主干和一级主枝上，顺势旋转；同一棵树的树结不会随重绘乱跳。
    out.push(`<g class="layer-knots">`);
    let knotCount = 0;
    for (const b of branches) {
      if (b.depth > 1 || b.w < 7.2 || knotCount >= 5) continue;
      const kh = hash32(params.seed + '|knot|' + b.path);
      const chance = b.depth === 0 ? 72 : 34;
      if ((kh % 100) >= chance) continue;
      knotCount++;
      const t = b.depth === 0 ? 0.38 + ((kh >>> 8) % 23) / 100 : 0.42 + ((kh >>> 8) % 16) / 100;
      const u = 1 - t;
      const qx = u * u * b.x + 2 * u * t * b.mx + t * t * b.ex;
      const qy = u * u * b.y + 2 * u * t * b.my + t * t * b.ey;
      const tx = 2 * u * (b.mx - b.x) + 2 * t * (b.ex - b.mx);
      const ty = 2 * u * (b.my - b.y) + 2 * t * (b.ey - b.my);
      const deg = Math.atan2(ty, tx) * 180 / Math.PI;
      const rad = Math.max(2.3, Math.min(4.2, b.w * (0.22 + ((kh >>> 14) % 5) * .012)));
      out.push(`<g transform="translate(${r1(qx)} ${r1(qy)}) rotate(${r1(deg)})">
        <ellipse rx="${r1(rad * .76)}" ry="${r1(rad * 1.34)}" fill="${pal.barkA}" opacity=".64"/>
        <path d="M${r1(-rad * .7)} ${r1(-rad * .25)} C${r1(-rad * .62)} ${r1(-rad * 1.42)}, ${r1(rad * .92)} ${r1(-rad * 1.08)}, ${r1(rad * .68)} ${r1(-rad * .12)} C${r1(rad * .38)} ${r1(rad * 1.05)}, ${r1(-rad * .55)} ${r1(rad * .82)}, ${r1(-rad * .7)} ${r1(-rad * .25)}Z" fill="${pal.barkA}" opacity=".78"/>
        <path d="M${r1(-rad * .88)} ${r1(-rad * .38)} C${r1(-rad * .55)} ${r1(-rad * 1.25)}, ${r1(rad * .72)} ${r1(-rad * 1.02)}, ${r1(rad * .7)} ${r1(-rad * .22)}" fill="none" stroke="${pal.barkC}" stroke-width=".76" stroke-linecap="round" opacity=".5"/>
        <path d="M${r1(-rad * .05)} ${r1(-rad * .68)} C${r1(rad * .62)} ${r1(-rad * .63)}, ${r1(rad * .58)} ${r1(rad * .28)}, ${r1(.08)} ${r1(rad * .56)}" fill="none" stroke="#fff7df" stroke-width=".7" stroke-linecap="round" opacity=".3"/>
      </g>`);
    }
    out.push(`</g>`);

    // 最后压一条窄高光，保留干净的轮廓边缘。
    out.push(`<g class="layer-hi" fill="none" stroke="#fff8e7" stroke-opacity=".5" stroke-linecap="round" transform="translate(${r1(lx)} ${r1(ly)})">`);
    for (const b of branches) {
      if (b.depth > 3) continue;
      out.push(`<path data-path="${b.path}" d="${b.d}" stroke-width="${Math.max(.62, b.w * 0.16).toFixed(2)}"/>`);
    }
    out.push(`</g>`);

    // 前层叶
    out.push(`<g class="leaves">`);
    frontPicked.forEach((l, i) => {
      const cls = i % 6 === 0 ? 'lvg' : 'lvg still';
      out.push(`<g class="${cls}" data-lx="${r1(l.x)}" data-ly="${r1(l.y)}" style="animation-delay:-${l.delay}s">${leaf(l.x, l.y, l.rot, l.sc, l.c)}</g>`);
    });
    out.push(`</g>`);

    // 挂果
    out.push(`<g class="decos">`);
    for (const d of decos) {
      out.push(`<g class="deco" data-id="${d.id}" data-sp="${d.species}" style="--d:-${d.delay}s">${drawDeco(d, pal)}</g>`);
    }
    out.push(`</g>`);

    // 浮游孢子
    out.push(`<g class="motes">`);
    const MR = rndOf('motes');
    for (let i = 0; i < 12; i++) {
      out.push(
        `<circle cx="${r1(90 + MR() * 280)}" cy="${r1(120 + MR() * 380)}" r="${(0.8 + MR() * 1.4).toFixed(2)}" fill="${pal.glow}" opacity=".5" style="animation-delay:-${(MR() * 9).toFixed(2)}s;animation-duration:${(6 + MR() * 6).toFixed(1)}s"/>`
      );
    }
    out.push(`</g>`);

    out.push(`</g>`);
    out.push(`</g>`);

    return {
      svg: out.join(''),
      stats: {
        branches: branches.length,
        tips: tips.length,
        leaves: backPicked.length + frontPicked.length,
        deco: decos.length,
        harvestable: decos.length,
        species: catCount,
        pruned: pruned.size,
        picked: picked.size,
        height: GROUND - minY,
        scale: Number(scale.toFixed(3)),
        palette: pal.name,
        glow: pal.glow,
        maxDepth,
        stage: stage.key,
        stageLabel: stage.label,
        sunTilt: Number((sunTilt * 57.3).toFixed(1)),
        newTilt
      }
    };
  }

  function mount(svg, params, level, animate) {
    const built = generate(params, level);
    svg.innerHTML = built.svg;
    if (animate !== false) {
      // 描边层 + 阴影层 + 高光层一起生长，否则生长过程中会露出黑色剪影
      const shadowMap = new Map();
      const litMap = new Map();
      svg.querySelectorAll('.layer-shadow path').forEach((p) => shadowMap.set(p.dataset.path, p));
      svg.querySelectorAll('.layer-lit path').forEach((p) => litMap.set(p.dataset.path, p));
      const hiMap = new Map();
      svg.querySelectorAll('.layer-hi path').forEach((p) => hiMap.set(p.dataset.path, p));

      const pairs = [];
      svg.querySelectorAll('path.br.draw').forEach((p) => {
        const mates = [shadowMap.get(p.dataset.path), litMap.get(p.dataset.path), hiMap.get(p.dataset.path)].filter(Boolean);
        try {
          const L = p.getTotalLength();
          p.style.strokeDasharray = L;
          p.style.strokeDashoffset = L;
          mates.forEach((m) => {
            m.style.strokeDasharray = L;
            m.style.strokeDashoffset = L;
          });
        } catch (e) {
          /* ignore */
        }
        pairs.push({ p, mates });
      });
      requestAnimationFrame(() => {
        pairs.forEach(({ p, mates }, i) => {
          const tr = `stroke-dashoffset .95s cubic-bezier(.22,.61,.36,1) ${(i * 0.014).toFixed(2)}s`;
          p.style.transition = tr;
          p.style.strokeDashoffset = 0;
          mates.forEach((m) => {
            m.style.transition = tr;
            m.style.strokeDashoffset = 0;
          });
        });
      });
    }
    return built;
  }

  window.TreeGen = { generate, mount, PALETTES, SPECIES, W, H, GROUND };
})();
