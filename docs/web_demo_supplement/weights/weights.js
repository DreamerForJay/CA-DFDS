// CIECAM02 channel-weight explorer (CA-DFDS). Data: samples.json + planes/ + zoom/ from CA-DFDS-finals scripts/export_web_supplement.py
// σ(w) = sqrt(wᵀ Σ w) with Σ the full-resolution 3×3 covariance → exact for any weights. Heat maps are display only.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const fmt = (v, d = 3) => (v == null || !isFinite(v) ? '—' : v.toFixed(d));
  const COLOR_ZH = { red: '紅', green: '綠', blue: '藍', black: '黑' };
  let META, SAMPLES, cur = null, planes = null, auto = true, autoTimer = null, autoIdx = 0;
  const w = { J: 0, a: 0, b: 0 };

  // ---------- colour maps (piecewise linear) ----------
  const lut = stops => {
    const out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i++) {
      const t = i / 255 * (stops.length - 1), k = Math.min(Math.floor(t), stops.length - 2), f = t - k;
      for (let c = 0; c < 3; c++) out[i * 3 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * f;
    }
    return out;
  };
  const INFERNO = lut([[0, 0, 4], [66, 10, 104], [147, 38, 103], [221, 81, 58], [252, 165, 10], [252, 255, 164]]);
  const VIRIDIS = lut([[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]]);
  const DIVERGE = lut([[33, 102, 172], [146, 197, 222], [247, 247, 247], [244, 165, 130], [178, 24, 43]]);

  // ---------- loading ----------
  async function decode(url) {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(bmp, 0, 0);
    return { w: bmp.width, h: bmp.height, d: x.getImageData(0, 0, bmp.width, bmp.height).data, bmp };
  }
  function split(lap, ch, mask) {
    const n = lap.w * lap.h, s = META.lap_scale;
    const L = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], CH = [new Uint8Array(n), new Uint8Array(n), new Uint8Array(n)], M = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) { L[c][i] = (lap.d[i * 4 + c] - 128) * s[c]; CH[c][i] = ch.d[i * 4 + c]; }
      M[i] = mask.d[i * 4] > 127 ? 1 : 0;
    }
    return { w: lap.w, h: lap.h, L, CH, M };
  }
  async function load(s) {
    $('load').textContent = '載入中…';
    const p = id => `planes/${s.id}_${id}.png`, z = id => `zoom/${s.id}_${id}.png`;
    const [img, l, c, m, zi, zl, zc, zm] = await Promise.all([decode(s.image), decode(p('lap')), decode(p('ch')), decode(p('mask')),
      decode(z('img')), decode(z('lap')), decode(z('ch')), decode(z('mask'))]);
    planes = { img, prev: split(l, c, m), zimg: zi, zoom: split(zl, zc, zm) };
    cur = s; $('load').textContent = `${COLOR_ZH[s.color]}色車 · 真實 ${s.gt_m.toFixed(1)} m · 遮罩 ${s.mask_pixels.toLocaleString()} 像素`;
    drawStatic(); update();
  }

  // ---------- drawing ----------
  function put(canvas, P, fn) {
    canvas.width = P.w; canvas.height = P.h;
    const x = canvas.getContext('2d'), im = x.createImageData(P.w, P.h);
    for (let i = 0; i < P.w * P.h; i++) { const [r, g, b] = fn(i); im.data[i * 4] = r; im.data[i * 4 + 1] = g; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    return x;
  }
  const dim = 60;
  function chan(P, c, map) {
    return i => { if (!P.M[i]) return [dim * .3, dim * .3, dim * .3]; const v = P.CH[c][i]; return [map[v * 3], map[v * 3 + 1], map[v * 3 + 2]]; };
  }
  function lapView(P, c) {     // signed Laplacian, fixed scale = encoding range
    const s = META.lap_scale[c] * 127;
    return i => { if (!P.M[i]) return [18, 18, 18]; const v = Math.max(0, Math.min(255, Math.round(128 + 127 * P.L[c][i] / s))); return [DIVERGE[v * 3], DIVERGE[v * 3 + 1], DIVERGE[v * 3 + 2]]; };
  }
  function drawStatic() {
    const P = planes.prev, Z = planes.zoom, [zx, zy] = cur.zoom_xy, st = META.preview.stride;
    const ci = $('cImg'); ci.width = 512; ci.height = 384; const x = ci.getContext('2d');
    x.drawImage(planes.img.bmp, 0, 0, 512, 384);
    const mc = new OffscreenCanvas(P.w, P.h), mx = mc.getContext('2d'), mi = mx.createImageData(P.w, P.h);
    for (let i = 0; i < P.w * P.h; i++) { mi.data[i * 4] = 176; mi.data[i * 4 + 1] = 58; mi.data[i * 4 + 2] = 46; mi.data[i * 4 + 3] = P.M[i] ? 90 : 0; }
    mx.putImageData(mi, 0, 0); x.drawImage(mc, 0, 0, 512, 384);
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(zx / st, zy / st, META.zoom.size / st, META.zoom.size / st);
    put($('cJ'), P, chan(P, 0, VIRIDIS)); put($('cA'), P, chan(P, 1, DIVERGE)); put($('cB'), P, chan(P, 2, DIVERGE));
    const zc = $('zImg'); zc.getContext('2d').drawImage(planes.zimg.bmp, 0, 0);
    put($('zJ'), Z, lapView(Z, 0)); put($('zA'), Z, lapView(Z, 1)); put($('zB'), Z, lapView(Z, 2));
  }
  function heat(P, wn, base) {
    const vmax = META.heat_vmax;
    return i => {
      if (!P.M[i]) return [14, 14, 14];
      const r = Math.abs(wn[0] * P.L[0][i] + wn[1] * P.L[1][i] + wn[2] * P.L[2][i]);
      if (base) {          // difference vs formal weights (signed, same fixed scale)
        const f = Math.abs(base[0] * P.L[0][i] + base[1] * P.L[1][i] + base[2] * P.L[2][i]);
        const v = Math.max(0, Math.min(255, Math.round(128 + 127 * (r - f) / (vmax * .5))));
        return [DIVERGE[v * 3], DIVERGE[v * 3 + 1], DIVERGE[v * 3 + 2]];
      }
      const v = Math.round(255 * Math.sqrt(Math.min(r / vmax, 1)));
      return [INFERNO[v * 3], INFERNO[v * 3 + 1], INFERNO[v * 3 + 2]];
    };
  }

  // ---------- numbers ----------
  const sigma = (S, v) => { let s = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += v[i] * S[i][j] * v[j]; return Math.sqrt(Math.max(s, 0)); };
  const curve = (co, s) => (co[0] * s * s + co[1] * s + co[2]) / 100;
  function update() {
    $('oJ').value = (+$('wJ').value).toFixed(3); $('oa').value = (+$('wa').value).toFixed(3); $('ob').value = (+$('wb').value).toFixed(3);
    const raw = [+$('wJ').value, +$('wa').value, +$('wb').value], sum = raw[0] + raw[1] + raw[2];
    if (!cur) return;
    const F = cur.formal, wf = META.formal_weights;
    $('fPred').textContent = `${F.pred_m.toFixed(2)} m`; $('fW').textContent = `(${wf.map(v => v.toFixed(4)).join(', ')})`;
    $('fS').textContent = F.sigma.toFixed(4); $('fGT').textContent = `${cur.gt_m.toFixed(2)} m`;
    $('fE').textContent = `${F.err_m >= 0 ? '+' : ''}${F.err_m.toFixed(2)} m`;
    $('gS').textContent = cur.gray.sigma.toFixed(4); $('gP').textContent = `${cur.gray.pred_m.toFixed(2)} m`;
    if (sum <= 0) {
      $('applied').textContent = '三個權重都是 0：至少要有一個權重大於 0 才能計算。';
      ['eS', 'eR', 'eD'].forEach(k => $(k).textContent = '—'); $('eNote').textContent = '';
      return;
    }
    const wn = raw.map(v => v / sum);
    $('applied').textContent = `實際套用（正規化，總和 = 1）：w_J = ${wn[0].toFixed(4)}，w_ac = ${wn[1].toFixed(4)}，w_bc = ${wn[2].toFixed(4)}`;
    const s = sigma(cur.cov, wn), same = wn.every((v, i) => Math.abs(v - wf[i]) < 5e-4);
    $('eS').textContent = s.toFixed(4); $('eR').textContent = `${(s / F.sigma * 100).toFixed(1)}%`;
    const [lo, hi] = META.calibration.sigma_range;
    if (same) { $('eD').textContent = `${F.pred_m.toFixed(2)} m（= 正式結果）`; $('eNote').textContent = '目前就是正式權重。'; }
    else if (s < lo || s > hi) { $('eD').textContent = '不適用'; $('eNote').textContent = `σ = ${s.toFixed(3)} 超出校正曲線建立時的範圍 ${lo.toFixed(2)}–${hi.toFixed(2)}，不輸出距離。`; }
    else {
      $('eD').textContent = `${curve(META.calibration.coef_cm, s).toFixed(2)} m`;
      $('eNote').textContent = '這條曲線是為正式權重擬合的；換權重後的距離只用來觀察趨勢，不是重新校正後的有效估測。';
    }
    put($('cHeat'), planes.prev, heat(planes.prev, wn)); put($('cDiff'), planes.prev, heat(planes.prev, wn, wf));
    put($('zHeat'), planes.zoom, heat(planes.zoom, wn));
    $('heatScale').textContent = `左圖：0 – ${META.heat_vmax.toFixed(1)}（平方根色階，固定）`;
    document.querySelectorAll('.presets button[data-p]').forEach(b => b.classList.toggle('active', b.dataset.p === activePreset(wn)));
  }
  function activePreset(wn) {
    const eq = v => wn.every((x, i) => Math.abs(x - v[i]) < 5e-4);
    if (eq(META.formal_weights)) return 'formal';
    if (eq([1, 0, 0])) return 'J'; if (eq([0, 1, 0])) return 'ac'; if (eq([0, 0, 1])) return 'bc';
    return '';
  }
  function setW(v) { $('wJ').value = v[0]; $('wa').value = v[1]; $('wb').value = v[2]; update(); }
  const PRESET = () => ({ formal: META.formal_weights, J: [1, 0, 0], ac: [0, 1, 0], bc: [0, 0, 1], reset: META.formal_weights });

  // ---------- auto tour (stops on any interaction) ----------
  function stopAuto() { auto = false; clearInterval(autoTimer); $('auto').textContent = '自動輪播：關'; $('auto').setAttribute('aria-pressed', 'false'); }
  function startAuto() {
    auto = true; $('auto').textContent = '自動輪播：開'; $('auto').setAttribute('aria-pressed', 'true');
    const seq = ['J', 'ac', 'bc', 'formal']; clearInterval(autoTimer);
    autoTimer = setInterval(() => { setW(PRESET()[seq[autoIdx++ % seq.length]]); }, 2600);
  }

  async function init() {
    const data = await (await fetch('samples.json')).json(); META = data.meta; SAMPLES = data.samples;
    const colors = [...new Set(SAMPLES.map(s => s.color))];
    $('color').innerHTML = colors.map(c => `<option value="${c}">${COLOR_ZH[c] || c}色</option>`).join('');
    const fillDist = () => {
      const c = $('color').value, prev = $('dist').value;
      $('dist').innerHTML = SAMPLES.filter(s => s.color === c).map(s => `<option value="${s.id}">${s.gt_m.toFixed(1)} m</option>`).join('');
      const same = [...$('dist').options].find(o => o.textContent === (SAMPLES.find(s => s.id === prev) || {}).gt_m?.toFixed(1) + ' m');
      if (same) $('dist').value = same.value;
    };
    $('color').value = 'red'; fillDist(); $('dist').value = SAMPLES.find(s => s.color === 'red' && s.T === 6).id;
    const sel = () => load(SAMPLES.find(s => s.id === $('dist').value));
    $('color').addEventListener('change', () => { fillDist(); sel(); });
    $('dist').addEventListener('change', sel);
    ['wJ', 'wa', 'wb'].forEach(k => $(k).addEventListener('input', () => { stopAuto(); update(); }));
    document.querySelectorAll('.presets button[data-p]').forEach(b => b.addEventListener('click', () => { stopAuto(); setW(PRESET()[b.dataset.p]); }));
    $('auto').addEventListener('click', () => (auto ? stopAuto() : startAuto()));
    setW(META.formal_weights);
    await sel();
    startAuto();
  }
  init().catch(e => { $('load').textContent = '資料載入失敗：' + e.message; console.error(e); });
})();
