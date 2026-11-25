(function () {
  'use strict';
  /* ============================================================
     后续各章「独立详解版」共用脚本。
     复用第一章已验证的排版与交互模式，遵循 modern-web-guidance:
     scrollspy / search-hidden-content / tabs / dark-mode-toggle /
     responsive-table / slider / motion / dialog / accessibility。
     ============================================================ */
  var D = window.RIEMANN_DATA || { pi: [], zeta: [], zeros: [], lean: {} };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var redrawers = [];

  /* ---------- resolved colors ---------- */
  var probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;';
  document.body.appendChild(probe);
  function C(name) { probe.style.color = 'var(' + name + ')'; return getComputedStyle(probe).color; }
  function P() {
    return { surface: C('--surface'), text: C('--text'), muted: C('--muted'), border: C('--border'),
      accent: C('--accent'), warm: C('--warm'), green: C('--green'), amber: C('--amber') };
  }

  /* ---------- KaTeX ---------- */
  var MACROS = {
    '\\Ree': '\\operatorname{Re}', '\\Imm': '\\operatorname{Im}',
    '\\Li': '\\operatorname{Li}', '\\pit': '\\pi(x)',
    '\\bigO': '\\mathcal{O}', '\\ee': '\\mathrm{e}',
    '\\dd': '\\,\\!\\mathrm{d}', '\\iu': '\\mathrm{i}',
    '\\Lmb': '\\Lambda', '\\Gam': '\\Gamma',
    '\\N': '\\mathbb{N}', '\\Z': '\\mathbb{Z}', '\\Q': '\\mathbb{Q}',
    '\\R': '\\mathbb{R}', '\\C': '\\mathbb{C}',
    '\\eps': '\\varepsilon', '\\abs': '\\lvert #1 \\rvert',
    '\\floor': '\\lfloor #1 \\rfloor', '\\lcm': '\\operatorname{lcm}',
    '\\texttt': '\\text{#1}'
  };
  var DELIMS = [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }];
  function renderAllMath() {
    $$('.math').forEach(function (el) {
      var tex = el.getAttribute('data-tex') || el.textContent;
      if (!tex) return;
      if (window.katex) {
        try { katex.render(tex, el, { displayMode: el.classList.contains('display'), throwOnError: false, strict: false, macros: MACROS }); }
        catch (e) { el.textContent = tex; }
      } else el.textContent = tex;
    });
  }
  function autoRender(root) {
    if (!window.renderMathInElement) return;
    try { renderMathInElement(root || document.body, { delimiters: DELIMS, throwOnError: false, strict: false, macros: MACROS }); } catch (e) {}
  }

  /* ---------- canvas helpers ---------- */
  function ctxOf(c) {
    var r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    }
    var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    return { ctx: x, w: w, h: h };
  }
  function drawChart(canvas, cfg) {
    if (!canvas) return;
    var c = ctxOf(canvas), ctx = c.ctx, w = c.w, h = c.h, p = P();
    var pad = { l: 56, r: 14, t: 14, b: 30 };
    var x0 = pad.l, y0 = pad.t, x1 = w - pad.r, y1 = h - pad.b;
    var X = function (v) { return x0 + (x1 - x0) * (v - cfg.xmin) / (cfg.xmax - cfg.xmin); };
    var Y = function (v) { return y1 - (y1 - y0) * (v - cfg.ymin) / (cfg.ymax - cfg.ymin); };
    ctx.font = '12px ' + getComputedStyle(document.body).fontFamily;
    (cfg.xticks || []).forEach(function (t) {
      var px = X(t[0]); ctx.strokeStyle = p.border; ctx.globalAlpha = .5;
      ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, y1); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = p.muted; ctx.textAlign = 'center'; ctx.fillText(t[1], px, y1 + 18);
    });
    (cfg.yticks || []).forEach(function (t) {
      var py = Y(t[0]); ctx.strokeStyle = p.border; ctx.globalAlpha = .5;
      ctx.beginPath(); ctx.moveTo(x0, py); ctx.lineTo(x1, py); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = p.muted; ctx.textAlign = 'right'; ctx.fillText(t[1], x0 - 7, py + 4);
    });
    ctx.strokeStyle = p.muted; ctx.globalAlpha = .8;
    ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.stroke();
    ctx.globalAlpha = 1;
    (cfg.series || []).forEach(function (s) {
      if (!s.pts.length) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2;
      ctx.setLineDash(s.dash || []); ctx.lineJoin = 'round';
      ctx.beginPath();
      s.pts.forEach(function (q, i) {
        var px = X(q[0]), py = Y(Math.max(cfg.ymin, Math.min(cfg.ymax, q[1])));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    });
    (cfg.markers || []).forEach(function (m) {
      ctx.fillStyle = m.color || p.warm;
      ctx.beginPath(); ctx.arc(X(m[0]), Y(m[1]), m.r || 4, 0, Math.PI * 2); ctx.fill();
    });
    canvas._chart = { X: X, pad: pad, w: w };
  }
  function ticks(lo, hi, step, fmt) {
    var a = []; for (var v = lo; v <= hi + 1e-9; v += step) a.push([v, fmt ? fmt(v) : String(v)]); return a;
  }
  function fmt(v, n) { return Number(v).toFixed(n === undefined ? 3 : n); }

  /* ---------- 数值工具（与 scripts/gen_data.py 同一套算法） ---------- */
  function gammaReal(x) {
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaReal(1 - x));
    var c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028,
      771.32342877765313, -176.61502916214059, 12.507343278686905,
      -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    var z = x - 1, a = c[0], i;
    for (i = 1; i < c.length; i++) a += c[i] / (z + i);
    var t = z + 7.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * a;
  }
  function etaEuler(s) {
    var K = 60, a = [], j, k, total = 0;
    for (j = 0; j <= K; j++) a.push(Math.pow(j + 1, -s));
    for (k = 0; k < K; k++) {
      total += a[0] / Math.pow(2, k + 1);
      for (j = 0; j < K - k; j++) a[j] = a[j] - a[j + 1];
    }
    return total;
  }
  function zetaReal(s) {
    if (Math.abs(s) < 1e-12) return -0.5;
    if (Math.abs(s - 1) < 1e-9) return NaN;
    if (s > 0) {
      var den = 1 - Math.pow(2, 1 - s);
      if (Math.abs(den) < 1e-12) return NaN;
      return etaEuler(s) / den;
    }
    return Math.pow(2, s) * Math.pow(Math.PI, s - 1) * Math.sin(Math.PI * s / 2) *
      gammaReal(1 - s) * zetaReal(1 - s);
  }
  function thetaFn(t) {
    var N = Math.max(1, Math.ceil(Math.sqrt(33 / (Math.PI * t)))), s = 1, n;
    for (n = 1; n <= N; n++) s += 2 * Math.exp(-Math.PI * n * n * t);
    return s;
  }
  function mobius(n) {
    var k = n, cnt = 0, d;
    for (d = 2; d * d <= k; d++) {
      if (k % d === 0) {
        k /= d; cnt++;
        if (k % d === 0) return 0;
        while (k % d === 0) k /= d;
      }
    }
    if (k > 1) cnt++;
    return (cnt % 2 === 0) ? 1 : -1;
  }
  function divisors(n) { var a = [], d; for (d = 1; d <= n; d++) if (n % d === 0) a.push(d); return a; }
  function sieve(n) { var a = new Uint8Array(n + 1), o = [], i, j; for (i = 2; i <= n; i++) if (!a[i]) { o.push(i); for (j = i * i; j <= n; j += i) a[j] = 1; } return o; }
  var PRIMES = sieve(200000);
  function piAt(N) { var lo = 0, hi = PRIMES.length - 1, b = 0, m; while (lo <= hi) { m = (lo + hi) >> 1; if (PRIMES[m] <= N) { b = m + 1; lo = m + 1; } else hi = m - 1; } return b; }

  /* ---------- 实验卡片外壳（统一注入，保证三端一致） ---------- */
  function labShell(el, cfg) {
    var html = '', i;
    if (cfg.controls && cfg.controls.length) {
      html += '<div class="ch1-controls">';
      for (i = 0; i < cfg.controls.length; i++) {
        var q = cfg.controls[i];
        html += '<div class="ch1-control"><label for="' + q.id + '">' + q.label + '</label>' +
          '<input type="range" id="' + q.id + '" min="' + q.min + '" max="' + q.max +
          '" step="' + q.step + '" value="' + q.value + '">' +
          '<output for="' + q.id + '" id="' + q.id + '-out"></output></div>';
      }
      html += '</div>';
    }
    if (cfg.canvas) html += '<canvas id="' + cfg.canvas + '" role="img" aria-label="' + esc(cfg.canvasLabel || '交互图') + '"></canvas>';
    if (cfg.readouts && cfg.readouts.length) {
      html += '<div class="ch1-readout" aria-live="polite">';
      for (i = 0; i < cfg.readouts.length; i++) {
        html += '<div><span>' + cfg.readouts[i].label + '</span><strong id="' + cfg.readouts[i].id + '">—</strong></div>';
      }
      html += '</div>';
    }
    el.insertAdjacentHTML('beforeend', html);
  }
  function setOut(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
  function num(id) { var e = document.getElementById(id); return e ? parseFloat(e.value) : 0; }
  function onLabChange(el, fn) {
    $$('input[type="range"]', el).forEach(function (r) { r.addEventListener('input', fn); });
    fn(); redrawers.push(fn);
  }

  /* ---------- 实验注册表 ---------- */
  var LAB = {};

  /* A. 实轴上的 ζ(s)：级数只在 s>1 收敛，延拓后处处有定义 */
  LAB['zeta-real'] = function (el) {
    labShell(el, {
      controls: [{ id: 'zr-s', label: '$s$（实轴上）', min: -3.5, max: 3.5, step: 0.02, value: 0.5 },
                 { id: 'zr-N', label: '级数项数 $N$', min: 10, max: 2000, step: 10, value: 200 }],
      canvas: 'zr-canvas', canvasLabel: '实轴上 ζ(s) 的曲线，s=1 为极点，负偶数为平凡零点',
      readouts: [{ label: '$\\zeta(s)$（延拓值）', id: 'zr-zeta' },
                 { label: '$\\sum_{n\\le N}n^{-s}$', id: 'zr-series' },
                 { label: '级数是否收敛', id: 'zr-conv' }]
    });
    function update() {
      var s = num('zr-s'), N = Math.round(num('zr-N')), z = zetaReal(s), i, ss = 0, ptsA = [], ptsB = [];
      for (i = 0; i <= 300; i++) {
        var u = -3.5 + 4.48 * i / 300;
        ptsA.push([u, Math.max(-2.2, Math.min(5.5, zetaReal(u)))]);
      }
      for (i = 0; i <= 300; i++) {
        var v = 1.02 + 2.48 * i / 300;
        ptsB.push([v, Math.max(-2.2, Math.min(5.5, zetaReal(v)))]);
      }
      drawChart($('#zr-canvas'), {
        xmin: -3.5, xmax: 3.5, ymin: -2.2, ymax: 5.5,
        xticks: [[-3, '-3'], [-2, '-2'], [-1, '-1'], [0, '0'], [1, '1'], [2, '2'], [3, '3']],
        yticks: [[-2, '-2'], [0, '0'], [2, '2'], [4, '4']],
        series: [{ pts: ptsA, color: P().accent, width: 2.6 }, { pts: ptsB, color: P().accent, width: 2.6 },
                 { pts: [[1, -2.2], [1, 5.5]], color: P().warm, width: 1.4, dash: [6, 5] }],
        markers: [[-2, 0], [0, -0.5], [s, Math.max(-2.2, Math.min(5.5, z))]]
      });
      setOut('zr-zeta', isNaN(z) ? '极点（∞）' : fmt(z, 6));
      if (s > 1) { for (i = 1; i <= N; i++) ss += Math.pow(i, -s); setOut('zr-series', fmt(ss, 6)); }
      else setOut('zr-series', '不适用');
      setOut('zr-conv', s > 1 ? '收敛（σ>1）' : '发散；用解析延拓求值');
    }
    onLabChange(el, update);
  };

  /* B. 完成的 Λ₀(s) 关于 s ↔ 1-s 对称（函数方程的数值检验） */
  LAB['lambda-symmetry'] = function (el) {
    labShell(el, {
      controls: [{ id: 'ls-s', label: '$s\\in(0,1)$', min: 0.05, max: 0.95, step: 0.01, value: 0.35 }],
      canvas: 'ls-canvas', canvasLabel: 'Λ₀(s) 在 (0,1) 上关于 1/2 对称',
      readouts: [{ label: '$\\Lambda_0(s)$', id: 'ls-left' },
                 { label: '$\\Lambda_0(1-s)$', id: 'ls-right' },
                 { label: '差值', id: 'ls-diff' }]
    });
    function L0(u) { return Math.pow(Math.PI, -u / 2) * gammaReal(u / 2) * zetaReal(u); }
    function update() {
      var s = num('ls-s'), a = L0(s), b = L0(1 - s), pts = [], i;
      for (i = 0; i <= 240; i++) { var u = 0.02 + 0.96 * i / 240; pts.push([u, Math.max(-12, L0(u))]); }
      drawChart($('#ls-canvas'), {
        xmin: 0, xmax: 1, ymin: -12, ymax: 0.5,
        xticks: [[0, '0'], [0.25, '¼'], [0.5, '½'], [0.75, '¾'], [1, '1']],
        yticks: [[-12, '-12'], [-8, '-8'], [-4, '-4'], [0, '0']],
        series: [{ pts: pts, color: P().accent, width: 2.6 },
                 { pts: [[0.5, -12], [0.5, 0.5]], color: P().warm, width: 1.3, dash: [5, 5] }],
        markers: [[s, Math.max(-12, a)], [1 - s, Math.max(-12, b)]]
      });
      setOut('ls-left', fmt(a, 6)); setOut('ls-right', fmt(b, 6));
      setOut('ls-diff', fmt(Math.abs(a - b), 2) + '（应约为 0）');
    }
    onLabChange(el, update);
  };

  /* C. Jacobi theta 变换公式 θ(t)=t^{-1/2}θ(1/t) */
  LAB['theta-transform'] = function (el) {
    labShell(el, {
      controls: [{ id: 'th-t', label: '$t&gt;0$', min: 0.05, max: 2.5, step: 0.01, value: 0.4 }],
      canvas: 'th-canvas', canvasLabel: 'θ(t) 与 t 的负二分之一次幂乘以 θ(1/t) 两条曲线重合',
      readouts: [{ label: '$\\theta(t)$', id: 'th-left' },
                 { label: '$t^{-1/2}\\theta(1/t)$', id: 'th-right' },
                 { label: '差值', id: 'th-diff' }]
    });
    function update() {
      var t = num('th-t'), a = thetaFn(t), b = Math.pow(t, -0.5) * thetaFn(1 / t), ptsA = [], ptsB = [], i;
      for (i = 0; i <= 220; i++) {
        var u = 0.05 + 2.45 * i / 220;
        ptsA.push([u, Math.min(6, thetaFn(u))]);
        ptsB.push([u, Math.min(6, Math.pow(u, -0.5) * thetaFn(1 / u))]);
      }
      drawChart($('#th-canvas'), {
        xmin: 0.05, xmax: 2.5, ymin: 0, ymax: 6,
        xticks: [[0.05, '0'], [0.5, '0.5'], [1, '1'], [1.5, '1.5'], [2, '2'], [2.5, '2.5']],
        yticks: [[0, '0'], [2, '2'], [4, '4'], [6, '6']],
        series: [{ pts: ptsA, color: P().accent, width: 2.6 },
                 { pts: ptsB, color: P().warm, width: 2, dash: [7, 5] }],
        markers: [[t, Math.min(6, a)]]
      });
      setOut('th-left', fmt(a, 8)); setOut('th-right', fmt(b, 8));
      setOut('th-diff', fmt(Math.abs(a - b), 2) + '（应约为 0）');
    }
    onLabChange(el, update);
  };

  /* D. 零点贡献的「波」：相对振幅 x^{β-1} 决定素数定理是否成立 */
  LAB['waves'] = function (el) {
    labShell(el, {
      controls: [{ id: 'wv-b', label: '零点实部 $\\beta=\\Ree\\rho$', min: 0, max: 1, step: 0.01, value: 0.5 },
                 { id: 'wv-g', label: '零点虚部 $\\gamma=\\Imm\\rho$', min: 1, max: 60, step: 0.5, value: 14.13 },
                 { id: 'wv-x', label: '$\\log_{10}x$', min: 1, max: 6, step: 0.05, value: 4 }],
      canvas: 'wv-canvas', canvasLabel: '零点贡献的相对振幅随 x 的变化',
      readouts: [{ label: '$x^{\\beta-1}$（相对振幅）', id: 'wv-amp' },
                 { label: '一项零点波的贡献', id: 'wv-wave' },
                 { label: '对素数定理的影响', id: 'wv-verdict' }]
    });
    function update() {
      var b = num('wv-b'), g = num('wv-g'), lx = num('wv-x'), env = [], wave = [], i;
      for (i = 0; i <= 400; i++) {
        var u = 1 + 5 * i / 400, x = Math.pow(10, u);
        env.push([u, Math.pow(x, b - 1)]);
        wave.push([u, Math.pow(x, b - 1) * Math.cos(g * Math.log(x))]);
      }
      drawChart($('#wv-canvas'), {
        xmin: 1, xmax: 6, ymin: -1.1, ymax: 1.1,
        xticks: [[1, '10'], [2, '100'], [3, '1k'], [4, '10k'], [5, '100k'], [6, '1M']],
        yticks: [[-1, '-1'], [0, '0'], [1, '1']],
        series: [{ pts: env, color: P().accent, width: 2.2 },
                 { pts: wave, color: P().warm, width: 2.2, dash: [5, 3] }],
        markers: [[lx, Math.pow(Math.pow(10, lx), b - 1)]]
      });
      var x0 = Math.pow(10, lx), amp = Math.pow(x0, b - 1);
      setOut('wv-amp', fmt(amp, 5));
      setOut('wv-wave', fmt(amp * Math.cos(g * Math.log(x0)), 5));
      setOut('wv-verdict', b >= 0.999 ? '与主角同阶 → PNT 失效' : (b < 0.6 ? 'RH 情形：误差 ≈ x^(-1/2)' : '趋于 0，但比 √x 大'));
    }
    onLabChange(el, update);
  };

  /* E. Möbius 函数与 ∑_{d|n} μ(d) = [n=1] */
  LAB['mobius'] = function (el) {
    labShell(el, {
      controls: [{ id: 'mb-n', label: '$n$', min: 1, max: 60, step: 1, value: 12 }],
      canvas: 'mb-canvas', canvasLabel: 'μ(k) 在 1 到 n 之间的取值柱状图',
      readouts: [{ label: '$n$ 的所有因子 $d$', id: 'mb-divs' },
                 { label: '$\\mu(d)$ 列表', id: 'mb-mus' },
                 { label: '$\\sum_{d\\mid n}\\mu(d)$', id: 'mb-sum' },
                 { label: '是否等于 $[n=1]$', id: 'mb-check' }]
    });
    function update() {
      var n = Math.round(num('mb-n')), ds = divisors(n), mus = ds.map(mobius), sum = mus.reduce(function (a, b) { return a + b; }, 0), i;
      var pts = [];
      for (i = 1; i <= n; i++) pts.push([i, mobius(i)]);
      drawChart($('#mb-canvas'), {
        xmin: 0.5, xmax: n + 0.5, ymin: -1.4, ymax: 1.4,
        xticks: n <= 20 ? ticks(1, n, Math.max(1, Math.round(n / 6)), function (v) { return String(Math.round(v)); })
          : [[1, '1'], [Math.round(n / 2), String(Math.round(n / 2))], [n, String(n)]],
        yticks: [[-1, '-1'], [0, '0'], [1, '1']],
        series: [{ pts: pts, color: P().accent, width: 2 }],
        markers: pts.map(function (q) { return [q[0], q[1]]; })
      });
      setOut('mb-divs', ds.join(', '));
      setOut('mb-mus', mus.join(', '));
      setOut('mb-sum', String(sum));
      setOut('mb-check', sum === (n === 1 ? 1 : 0) ? '成立 ✓' : '不成立 ✗');
    }
    onLabChange(el, update);
  };

  /* F. 三角不等式 3+4cosθ+cos2θ = 2(1+cosθ)² ≥ 0 */
  LAB['trig'] = function (el) {
    labShell(el, {
      controls: [{ id: 'tg-th', label: '$\\theta$', min: 0, max: 6.28, step: 0.01, value: 1 }],
      canvas: 'tg-canvas', canvasLabel: '3+4cosθ+cos2θ 与 2(1+cosθ)² 完全重合且非负',
      readouts: [{ label: '$3+4\\cos\\theta+\\cos2\\theta$', id: 'tg-f' },
                 { label: '$2(1+\\cos\\theta)^2$', id: 'tg-g' },
                 { label: '最小值', id: 'tg-min' }]
    });
    function F(t) { return 3 + 4 * Math.cos(t) + Math.cos(2 * t); }
    function G(t) { return 2 * Math.pow(1 + Math.cos(t), 2); }
    function update() {
      var t = num('tg-th'), a = [], b = [], i;
      for (i = 0; i <= 320; i++) { var u = 6.28 * i / 320; a.push([u, F(u)]); b.push([u, G(u)]); }
      drawChart($('#tg-canvas'), {
        xmin: 0, xmax: 6.28, ymin: -0.4, ymax: 8.4,
        xticks: [[0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π'], [3 * Math.PI / 2, '3π/2'], [6.28, '2π']],
        yticks: [[0, '0'], [2, '2'], [4, '4'], [6, '6'], [8, '8']],
        series: [{ pts: a, color: P().accent, width: 2.6 }, { pts: b, color: P().warm, width: 2, dash: [7, 5] }],
        markers: [[t, F(t)]]
      });
      setOut('tg-f', fmt(F(t), 6)); setOut('tg-g', fmt(G(t), 6));
      setOut('tg-min', '0（在 θ=π 取到）');
    }
    onLabChange(el, update);
  };

  /* G. π(x) 与 Li(x)、x/log x 的比较 */
  LAB['pnt-error'] = function (el) {
    if (!D.pi.length) return;
    labShell(el, {
      controls: [{ id: 'pe-i', label: '观察上限 $x$', min: 0, max: D.pi.length - 1, step: 1, value: D.pi.length - 1 }],
      canvas: 'pe-canvas', canvasLabel: 'π(x)、Li(x) 与 x/log x 三条曲线',
      readouts: [{ label: '$x$', id: 'pe-x' }, { label: '$\\pi(x)$', id: 'pe-pi' },
                 { label: '$\\Li(x)$', id: 'pe-li' }, { label: '$\\Li(x)-\\pi(x)$', id: 'pe-err' }]
    });
    function update() {
      var i = Math.round(num('pe-i')), row = D.pi[Math.max(0, Math.min(D.pi.length - 1, i))];
      var a = [], b = [], c = [];
      D.pi.forEach(function (r) { a.push([r[0], r[1]]); b.push([r[0], r[2]]); c.push([r[0], r[3]]); });
      drawChart($('#pe-canvas'), {
        xmin: 0, xmax: 100000, ymin: 0, ymax: 10200,
        xticks: [[0, '0'], [20000, '20k'], [40000, '40k'], [60000, '60k'], [80000, '80k'], [100000, '100k']],
        yticks: [[0, '0'], [2500, '2.5k'], [5000, '5k'], [7500, '7.5k'], [10000, '10k']],
        series: [{ pts: a, color: P().accent, width: 2.4 }, { pts: b, color: P().warm, width: 2, dash: [7, 5] },
                 { pts: c, color: P().green, width: 2, dash: [2, 4] }],
        markers: [[row[0], row[1]]]
      });
      setOut('pe-x', row[0].toLocaleString()); setOut('pe-pi', String(row[1]));
      setOut('pe-li', fmt(row[2], 2)); setOut('pe-err', fmt(row[2] - row[1], 2));
    }
    onLabChange(el, update);
  };

  /* H. Riemann–von Mangoldt 零点计数公式 */
  LAB['zero-count'] = function (el) {
    labShell(el, {
      controls: [{ id: 'zc-T', label: '高度上限 $T$', min: 0, max: 100, step: 0.5, value: 60 }],
      canvas: 'zc-canvas', canvasLabel: 'N(T) 阶梯函数与 Riemann–von Mangoldt 光滑近似',
      readouts: [{ label: '$N(T)$（前 14 个零点）', id: 'zc-N' },
                 { label: '$\\frac{T}{2\\pi}\\log\\frac{T}{2\\pi}-\\frac{T}{2\\pi}$', id: 'zc-rvm' },
                 { label: '差值', id: 'zc-diff' }]
    });
    function rvm(T) { return T <= 0 ? 0 : T / (2 * Math.PI) * Math.log(T / (2 * Math.PI)) - T / (2 * Math.PI); }
    function update() {
      var T = num('zc-T'), cnt = D.zeros.filter(function (z) { return z <= T; }).length, step = [], sm = [], i;
      var last = 0;
      step.push([0, 0]);
      D.zeros.forEach(function (z) { step.push([z, last]); step.push([z, last + 1]); last += 1; });
      step.push([100, last]);
      for (i = 0; i <= 200; i++) { var u = 100 * i / 200; sm.push([u, rvm(u)]); }
      drawChart($('#zc-canvas'), {
        xmin: 0, xmax: 100, ymin: 0, ymax: 16,
        xticks: [[0, '0'], [20, '20'], [40, '40'], [60, '60'], [80, '80'], [100, '100']],
        yticks: [[0, '0'], [4, '4'], [8, '8'], [12, '12'], [16, '16']],
        series: [{ pts: step, color: P().accent, width: 2.4 }, { pts: sm, color: P().warm, width: 2, dash: [7, 5] }],
        markers: [[T, cnt], [T, rvm(T)]]
      });
      setOut('zc-N', String(cnt)); setOut('zc-rvm', fmt(rvm(T), 3)); setOut('zc-diff', fmt(cnt - rvm(T), 3));
    }
    onLabChange(el, update);
  };

  /* I. Riemann–Siegel Z(t)：临界线上找零点靠变号 */
  LAB['rs-Z'] = function (el) {
    labShell(el, {
      controls: [{ id: 'rs-t0', label: '起始高度 $t_0$', min: 10, max: 200, step: 1, value: 30 },
                 { id: 'rs-span', label: '窗口长度', min: 5, max: 60, step: 1, value: 30 }],
      canvas: 'rs-canvas', canvasLabel: 'Z(t) 的振荡曲线，变号处即临界线上的零点',
      readouts: [{ label: '主和项数 $N=\\lfloor\\sqrt{t/2\\pi}\\rfloor$', id: 'rs-N' },
                 { label: '窗口内变号点数', id: 'rs-zeros' },
                 { label: '$Z(t_0)$', id: 'rs-val' }]
    });
    function thetaR(t) { return t / 2 * Math.log(t / (2 * Math.PI)) - t / 2 - Math.PI / 8 + 1 / (48 * t); }
    function Z(t) {
      var N = Math.max(1, Math.floor(Math.sqrt(t / (2 * Math.PI)))), th = thetaR(t), s = 0, n;
      for (n = 1; n <= N; n++) s += Math.cos(th - t * Math.log(n)) / Math.sqrt(n);
      return 2 * s;
    }
    function update() {
      var t0 = num('rs-t0'), span = num('rs-span'), pts = [], i, zprev = null, crossings = [];
      for (i = 0; i <= 500; i++) {
        var t = t0 + span * i / 500, z = Z(t);
        pts.push([t, Math.max(-8, Math.min(8, z))]);
        if (zprev !== null && ((zprev < 0 && z >= 0) || (zprev > 0 && z <= 0))) crossings.push(t);
        zprev = z;
      }
      drawChart($('#rs-canvas'), {
        xmin: t0, xmax: t0 + span, ymin: -8, ymax: 8,
        xticks: ticks(t0, t0 + span, Math.max(1, Math.round(span / 5)), function (v) { return String(Math.round(v)); }),
        yticks: [[-8, '-8'], [-4, '-4'], [0, '0'], [4, '4'], [8, '8']],
        series: [{ pts: pts, color: P().accent, width: 2 },
                 { pts: [[t0, 0], [t0 + span, 0]], color: P().muted, width: 1, dash: [3, 4] }],
        markers: crossings.map(function (t) { return [t, 0]; })
      });
      setOut('rs-N', String(Math.max(1, Math.floor(Math.sqrt(t0 / (2 * Math.PI))))));
      setOut('rs-zeros', String(crossings.length));
      setOut('rs-val', fmt(Z(t0), 5));
    }
    onLabChange(el, update);
  };

  /* J. 有限几何和 = (1-x^n)/(1-x) */
  LAB['geom-sum'] = function (el) {
    labShell(el, {
      controls: [{ id: 'gs-x', label: '$x$', min: -0.9, max: 0.9, step: 0.01, value: 0.5 },
                 { id: 'gs-n', label: '项数 $n$', min: 0, max: 20, step: 1, value: 5 }],
      canvas: 'gs-canvas', canvasLabel: '部分和与闭式解随项数变化',
      readouts: [{ label: '$\\sum_{k&lt;n}x^k$', id: 'gs-lhs' },
                 { label: '$(1-x^n)/(1-x)$', id: 'gs-rhs' },
                 { label: '差值', id: 'gs-diff' }]
    });
    function update() {
      var x = num('gs-x'), n = Math.round(num('gs-n')), pts = [], lim = [], i, s = 0;
      for (i = 0; i <= 20; i++) { pts.push([i, s]); lim.push([i, 1 / (1 - x)]); if (i < 20) s += Math.pow(x, i); }
      drawChart($('#gs-canvas'), {
        xmin: 0, xmax: 20, ymin: -1, ymax: Math.max(2.2, 1 / (1 - x) + .3),
        xticks: ticks(0, 20, 5, function (v) { return String(v); }),
        yticks: ticks(0, Math.max(2, 1 / (1 - x)), Math.max(.5, 1 / (2 * (1 - x))), function (v) { return fmt(v, 1); }),
        series: [{ pts: pts, color: P().accent, width: 2.4 }, { pts: lim, color: P().warm, width: 1.8, dash: [7, 5] }],
        markers: [[n, n === 0 ? 0 : (1 - Math.pow(x, n)) / (1 - x)]]
      });
      var lhs = 0; for (i = 0; i < n; i++) lhs += Math.pow(x, i);
      var rhs = (1 - Math.pow(x, n)) / (1 - x);
      setOut('gs-lhs', fmt(lhs, 8)); setOut('gs-rhs', fmt(rhs, 8));
      setOut('gs-diff', fmt(Math.abs(lhs - rhs), 2) + '（应约为 0）');
    }
    onLabChange(el, update);
  };

  /* ---------- 全书章节导航 / 上下章 / 页脚（统一注入） ---------- */
  var CHAPTERS = [
    { id: '0', file: 'index.html', label: '总讲义' },
    { id: '1', file: 'chapter1.html', label: '第一章 · 欧拉' },
    { id: '2', file: 'chapter2.html', label: '第二章 · 1859 论文' },
    { id: '3', file: 'chapter3.html', label: '第三章 · 显式公式' },
    { id: '4', file: 'chapter4.html', label: '第四章 · 零点与 PNT' },
    { id: '5', file: 'chapter5.html', label: '第五章 · 遗产' },
    { id: '6', file: 'chapter6.html', label: '第六章 · 为什么形式化' },
    { id: '7', file: 'chapter7.html', label: '第七章 · 初等数论形式化' },
    { id: '8', file: 'chapter8.html', label: '第八章 · 把黎曼写进 Lean' },
    { id: 'A', file: 'appendixA.html', label: '附录 A · 分析工具箱' },
    { id: 'B', file: 'appendixB.html', label: '附录 B · 习题解答' }
  ];
  var cur = document.body.getAttribute('data-chapter') || '0';
  var idx = CHAPTERS.findIndex(function (c) { return c.id === cur; });
  var nav = $('#chapter-nav');
  if (nav) {
    var h = '<p>全书章节（每章都有独立详解页）</p><ul>';
    CHAPTERS.forEach(function (c) {
      h += '<li><a href="' + c.file + '"' + (c.id === cur ? ' aria-current="page"' : '') + '>' + c.label + '</a></li>';
    });
    h += '</ul>';
    nav.innerHTML = h;
  }
  var pager = $('#chapter-pager');
  if (pager) {
    var prev = idx > 0 ? CHAPTERS[idx - 1] : null, next = idx >= 0 && idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
    pager.innerHTML = (prev ? '<a class="ch1-btn" href="' + prev.file + '">← ' + prev.label + '</a>' : '') +
      '<a class="ch1-btn" href="index.html">总讲义</a>' +
      (next ? '<a class="ch1-btn primary" href="' + next.file + '">' + next.label + ' →</a>' : '');
  }
  var footer = $('#chapter-footer');
  if (footer) {
    var name = idx >= 0 ? CHAPTERS[idx].label : '独立详解版';
    footer.innerHTML = '<p>' + name + ' · 配套仓库 <a href="https://github.com/tigeregit/riemann-number-theory-lecture">riemann-number-theory-lecture</a></p>' +
      '<p><a href="index.html">返回总讲义</a> · 公式由本地 KaTeX 渲染 · 全部 Lean 代码经内核检查</p>';
  }

  /* ---------- Lean 标签页（hidden="until-found"，页内查找可搜） ---------- */
  var LEAN_LABELS = { basic: 'Basic.lean', euclid: 'Euclid.lean', eulerproduct: 'EulerProduct.lean',
    moebius: 'Moebius.lean', pc: 'PrimeCounting.lean', zeta: 'ZetaStatements.lean', ex: 'Exercises.lean',
    ch1: 'Chapter1.lean', bz: 'Bezout.lean', ch2: 'Chapter2.lean', ch3: 'Chapter3.lean',
    ch4: 'Chapter4.lean', ch5: 'Chapter5.lean', ch6: 'Chapter6.lean', ch7: 'Chapter7.lean',
    ch8: 'Chapter8.lean' };
  function hl(src) {
    var KW = /\b(import|module|public|open|scoped|namespace|end|section|def|theorem|lemma|example|axiom|instance|class|structure|inductive|where|by|have|let|in|if|then|else|match|with|intro|exact|refine|apply|rw|simp|simpa|omega|ring|nlinarith|linarith|norm_num|decide|native_decide|by_contra|rintro|rcases|cases|induction|calc|unfold|show|from|sorry|noncomputable|partial|opaque|unsafe|variable|universe|private|protected|macro|syntax|eval|check|print|positivity|field_simp|aesop|grind|rfl|ext|funext)\b/g;
    return String(src).split('\n').map(function (line) {
      var i = line.indexOf('--'), code = i >= 0 ? line.slice(0, i) : line, cm = i >= 0 ? line.slice(i) : '';
      return esc(code).replace(KW, '<span class="kw">$1</span>') +
        (cm ? '<span class="cm">' + esc(cm) + '</span>' : '');
    }).join('\n');
  }
  $$('[data-lean]').forEach(function (wrap) {
    var keys = wrap.getAttribute('data-lean').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!keys.length) return;
    var h = '<div class="ch1-tablist" role="tablist" aria-label="Lean 源码文件">';
    keys.forEach(function (k, i) {
      h += '<button type="button" id="lean-tab-' + i + '" role="tab" aria-controls="lean-panel-' + i +
        '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? '0' : '-1') + '"' +
        '>' + esc(LEAN_LABELS[k] || k) + '</button>';
    });
    h += '</div><div class="ch1-tabpanels">';
    keys.forEach(function (k, i) {
      h += '<div id="lean-panel-' + i + '" role="tabpanel" aria-labelledby="lean-tab-' + i + '"' +
        (i === 0 ? ' tabindex="0"' : ' hidden="until-found"') + '><div class="ch1-panel-inner"><pre><code>' +
        hl(D.lean[k] || '（源码缺失）') + '</code></pre></div></div>';
    });
    h += '</div>';
    wrap.innerHTML = h;
    var tabs = $$('.ch1-tablist button', wrap), panels = $$('.ch1-tabpanels > [role="tabpanel"]', wrap);
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.setAttribute('tabindex', on ? '0' : '-1');
      });
      panels.forEach(function (pn, j) {
        if (i === j) { pn.removeAttribute('hidden'); pn.setAttribute('tabindex', '0'); }
        else { pn.setAttribute('hidden', 'until-found'); pn.removeAttribute('tabindex'); }
      });
      tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      panels[i].addEventListener('beforematch', function () { select(i, false); });
    });
    /* 始终绑定方向键：Chrome 的原生 focusgroup 只移动焦点，不触发 click/select，
       无法同步 aria-selected 与面板；用我们自己的处理器接管（含 roving tabindex）。 */
    $('.ch1-tablist', wrap).addEventListener('keydown', function (e) {
      var i = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }), j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(j, true); }
    });
  });

  /* ---------- 逐战术步骤器（页面用 <script type="application/json" id="step-data"> 提供数据） ---------- */
  var sd = $('#step-data');
  if (sd) {
    var STEPS = [];
    try { STEPS = JSON.parse(sd.textContent); } catch (e) { STEPS = []; }
    var src = $('#ch-step-src'), goal = $('#ch-step-goal'), ctx = $('#ch-step-ctx');
    if (STEPS.length && src && goal && ctx) {
      var si = 0;
      function stepRender() {
        var s = STEPS[si];
        src.innerHTML = (s.lines || []).map(function (l, i) {
          return (i === s.active ? '<span class="line-active">' : '<span>') + esc(l) + '</span>';
        }).join('\n');
        goal.textContent = s.goal || ''; ctx.textContent = s.ctx || '';
        setOut('ch-step-count', (si + 1) + ' / ' + STEPS.length);
        var pv = $('#ch-step-prev'), nx = $('#ch-step-next');
        if (pv) pv.disabled = si === 0;
        if (nx) nx.disabled = si === STEPS.length - 1;
      }
      var pv = $('#ch-step-prev'), nx = $('#ch-step-next');
      if (pv) pv.addEventListener('click', function () { if (si > 0) { si--; stepRender(); } });
      if (nx) nx.addEventListener('click', function () { if (si < STEPS.length - 1) { si++; stepRender(); } });
      stepRender();
    }
  }

  /* ---------- 原生 range：保留键盘/触摸/AT 行为 ---------- */
  function syncRange(el) {
    el.style.setProperty('--attr-min', el.min || 0);
    el.style.setProperty('--attr-max', el.max || 100);
    el.style.setProperty('--control-value', el.value);
    var t = (parseFloat(el.step) < 1) ? parseFloat(el.value).toFixed(2) : String(Math.round(parseFloat(el.value)));
    var out = document.querySelector('output[for="' + el.id + '"]');
    if (out) out.textContent = t;
    el.setAttribute('aria-valuetext', t);
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.type === 'range') syncRange(e.target); });

  /* ---------- 主题 / 字号（与第一章共用同一 localStorage 键，跨章保持一致） ---------- */
  var meta = document.querySelector('meta[name="color-scheme"]');
  var dlg = $('#ch1-settings'), form = dlg ? dlg.querySelector('form') : null;
  function syncRadios(name, value) {
    $$('input[name="' + name + '"]').forEach(function (r) { r.checked = (r.value === value); });
  }
  function applyScheme(v, persist) {
    if (meta) meta.content = (v === 'system' || !v) ? 'light dark' : v;
    if (persist !== false) {
      try { if (v === 'system' || !v) localStorage.removeItem('ch1-color-scheme'); else localStorage.setItem('ch1-color-scheme', v); } catch (e) {}
    }
    syncRadios('scheme', v || 'system');
    redrawers.forEach(function (f) { try { f(); } catch (e) {} });
  }
  if ($('#ch1-settings-open')) $('#ch1-settings-open').addEventListener('click', function () { dlg.showModal(); });
  if (form) form.addEventListener('submit', function (e) {
    if (!e.submitter || e.submitter.value !== 'apply') return;
    applyScheme((form.querySelector('input[name="scheme"]:checked') || {}).value || 'system');
    var sc = (form.querySelector('input[name="scale"]:checked') || {}).value || 'normal';
    document.documentElement.dataset.scale = sc;
    try { localStorage.setItem('ch1-scale', sc); } catch (err) {}
  });
  try {
    var st = localStorage.getItem('ch1-color-scheme'); if (st) applyScheme(st, false);
    var sc = localStorage.getItem('ch1-scale');
    if (sc) { document.documentElement.dataset.scale = sc; syncRadios('scale', sc); }
  } catch (e) {}
  var q = new URLSearchParams(location.search).get('theme');
  if (q === 'light' || q === 'dark' || q === 'system') applyScheme(q, false);
  window.addEventListener('storage', function (e) {
    if (e.key === 'ch1-color-scheme') applyScheme(e.newValue || 'system', false);
    if (e.key === 'ch1-scale') {
      var v = e.newValue || 'normal';
      document.documentElement.dataset.scale = v;
      syncRadios('scale', v);
    }
  });

  /* ---------- scrollspy + 进度回退 ---------- */
  var links = $$('.ch1-toc a');
  function syncAria() {
    var curA = document.querySelector('.ch1-toc a:target-current') || document.querySelector('.ch1-toc a.target-current');
    links.forEach(function (a) { a.setAttribute('aria-current', a === curA ? 'true' : 'false'); });
  }
  if (CSS.supports && CSS.supports('scroll-target-group: auto')) { syncAria(); document.addEventListener('scrollend', syncAria); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) {
      if (en.isIntersecting) links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + en.target.id;
        a.classList.toggle('target-current', on); a.setAttribute('aria-current', String(on));
      });
    }); }, { rootMargin: '-45% 0px -45% 0px' });
    $$('main section[id]').forEach(function (s) { io.observe(s); });
  }
  if (!(CSS.supports && CSS.supports('animation-timeline', 'scroll()'))) {
    var bar = $('#ch1-progress');
    if (bar) {
      var onScroll = function () {
        var m = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = 'scaleX(' + (m > 0 ? window.scrollY / m : 0) + ')';
      };
      window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    }
  }

  /* ---------- 实验卡片初始化（在 KaTeX 之前建好 DOM） ---------- */
  $$('[data-lab]').forEach(function (el) {
    var fn = LAB[el.getAttribute('data-lab')];
    if (fn) { try { fn(el); } catch (e) { if (window.console) console.error('lab error', e); } }
  });
  $$('input[type="range"]').forEach(syncRange);

  /* ---------- KaTeX ---------- */
  renderAllMath();
  autoRender(document.body);

  /* ---------- 入场动画（尊重 prefers-reduced-motion） ---------- */
  if (!reduceMQ.matches) {
    var rv = $$('.ch1-proof, .ch1-lab, .ch1-table-wrapper, .ch1-note, .ch1-tabs, .ch1-chapters');
    rv.forEach(function (el) { el.classList.add('ch1-reveal'); });
    if ('IntersectionObserver' in window) {
      var rio = new IntersectionObserver(function (es) { es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); }
      }); }, { rootMargin: '0px 0px -6% 0px', threshold: .05 });
      rv.forEach(function (el) { rio.observe(el); });
    }
    setTimeout(function () { rv.forEach(function (el) { el.classList.add('in'); }); }, 1500);
  }

  /* ---------- 互斥 name 的降级（本套页面不使用互斥折叠，保留兜底） ---------- */
  if (!Object.hasOwn(HTMLDetailsElement.prototype, 'name')) {
    document.addEventListener('toggle', function (e) {
      var d = e.target;
      if (!(d instanceof HTMLDetailsElement) || !d.open || !d.hasAttribute('name')) return;
      var n = CSS.escape(d.getAttribute('name'));
      $$('details[name="' + n + '"]').forEach(function (o) { if (o !== d) o.open = false; });
    }, true);
  }

  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt); rt = setTimeout(function () { redrawers.forEach(function (f) { try { f(); } catch (e) {} }); }, 120);
  });

  /* 暴露给页面内联脚本 */
  window.CH = { D: D, P: P, drawChart: drawChart, ticks: ticks, zetaReal: zetaReal,
    gammaReal: gammaReal, thetaFn: thetaFn, mobius: mobius, divisors: divisors,
    piAt: piAt, PRIMES: PRIMES, esc: esc, hl: hl, redrawers: redrawers, fmt: fmt };
})();
