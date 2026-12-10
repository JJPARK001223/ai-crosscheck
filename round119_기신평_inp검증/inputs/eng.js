/* ENG — axisymmetric linear-elastic FEA + SCL stress linearization (ASME VIII-2 Annex 5-A)
   + ASME III NB-3200 classification. Units: mm, N, MPa. No DOM. */
var ENG = (function () {
  'use strict';
  var PI = Math.PI;

  /* ---------- defaults / presets ---------- */
  function defaults() { return preset('mine'); }
  function preset(k) {
    var base = { E: 200000, nu: 0.3, nt: 4, grow: 0.12, hmaxF: 4, LcF: 5.5, integ: 'full', recovery: 'direct', nScl: 51, scan0: -300, scan1: 400, scanN: 61, mat: '', Tdes: 40, sid: '', sname: '', abq: { ver: {}, scl: {} } };
    if (k === 'verify') return Object.assign(base, { shape: 'cyl', Ri: 100, t: 50, t2: 50, P: 10, Sm: 184, Lcyl: 50, endBC: 'planeStrain', nt: 8, scan0: 0, scan1: 50,
      scl: [{ name: 'SCL-1 중앙', mode: 'rz', ri: 100, zi: 25, ro: 150, zo: 25, mem: 'Pm', ben: 'Pb', basis: '과제 지정 분류(공통 검증 모델 표: P_m / P_b). 원거리 원통 내압 막 = P_m(NB-3217-1); 두께 방향 굽힘은 과제 지정에 따라 P_b로 판정' }] });
    return Object.assign(base, { shape: 'ell21', Ri: 600, t: 40, t2: 40, P: 7.0, Sm: 161, mat: 'SA516-70', endBC: 'closedEnd',
      scl: [
        { name: 'A 원통 원거리', mode: 's', s: -500, mem: 'Pm', ben: 'Q' },
        { name: 'A2 Abaqus 절점 s=-490', mode: 's', s: -490, mem: 'Pm', ben: 'Q', basis: 'Abaqus 비교용: A를 메쉬 절점 선(내면 136 → 외면 140)으로 옮긴 SCL. 판정은 A와 같음' },
        { name: 'B 불연속부', mode: 's', s: 0, mem: 'PL', ben: 'Q' },
        { name: 'C hot spot', mode: 'auto', s: 100, mem: 'PL', ben: 'Q' },
        { name: 'C2 Abaqus 절점 s=77.9546', mode: 's', s: 77.9546, mem: 'PL', ben: 'Q', basis: 'Abaqus 비교용: hot spot C에 가장 가까운 메쉬 절점 선(내면 458 → 외면 462). 판정은 C와 같음' },
        { name: 'D 헤드 crown', mode: 'crown', mem: 'Pm', ben: 'Pb' }
      ] });
  }

  /* ---------- geometry: inner curve p(s), unit wall normal n(s), thickness t(s) ---------- */
  function headArc(a, b) { // quarter ellipse r=a cos th, z=b sin th, th 0..pi/2; arc-length table
    var N = 4000, th = [0], S = [0], f = function (q) { return Math.sqrt(a * a * Math.sin(q) * Math.sin(q) + b * b * Math.cos(q) * Math.cos(q)); };
    for (var i = 1; i <= N; i++) { var q0 = (i - 1) * PI / 2 / N, q1 = i * PI / 2 / N; th.push(q1); S.push(S[i - 1] + (q1 - q0) / 6 * (f(q0) + 4 * f((q0 + q1) / 2) + f(q1))); }
    return { th: th, S: S, L: S[N], thAt: function (s) {
      if (s <= 0) return 0; if (s >= S[N]) return PI / 2;
      var lo = 0, hi = N; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (S[m] < s) lo = m; else hi = m; }
      var q = th[lo] + (s - S[lo]) / (S[hi] - S[lo]) * (th[hi] - th[lo]);
      for (var k = 0; k < 3; k++) { // Newton polish on s(q)
        var sq = S[lo] + (function (q0, q1) { return (q1 - q0) / 6 * (f(q0) + 4 * f((q0 + q1) / 2) + f(q1)); })(th[lo], q);
        q -= (sq - s) / f(q);
      }
      return q; } };
  }
  function makeGeom(inp) {
    var Ri = inp.Ri, t = inp.t, g = { shape: inp.shape, Ri: Ri, t: t };
    var Rm = Ri + t / 2;
    if (inp.shape === 'cyl') {
      g.sMin = 0; g.sMax = inp.Lcyl; g.focus = []; g.kinks = [];
      g.p = function (s) { return [Ri, s]; }; g.n = function () { return [1, 0]; }; g.th = function () { return t; };
      g.Lc = inp.Lcyl; g.Lreq = 5 * Math.sqrt(Rm * t);
      g.region = function () { return '원통'; };
      return g;
    }
    if (inp.shape === 'taper') {
      var t1 = t, t2 = inp.t2, Lt = 3 * (t2 - t1);
      var L1 = Math.ceil(inp.LcF * Math.sqrt((Ri + t1 / 2) * t1) / 10) * 10, L2 = Math.ceil(inp.LcF * Math.sqrt((Ri + t2 / 2) * t2) / 10) * 10;
      g.t1 = t1; g.t2 = t2; g.Lt = Lt; g.sMin = -L1; g.sMax = Lt + L2; g.focus = [0, Lt]; g.kinks = [0, Lt];
      g.p = function (s) { return [Ri, s]; }; g.n = function () { return [1, 0]; };
      g.th = function (s) { return s <= 0 ? t1 : s >= Lt ? t2 : t1 + s / 3; };
      g.Lc = L1; g.Lreq = 5 * Math.sqrt((Ri + t1 / 2) * t1); g.L2 = L2; g.L2req = 5 * Math.sqrt((Ri + t2 / 2) * t2);
      g.region = function (s) { return s < 0 ? '얇은 원통' : s <= Lt ? '테이퍼' : '두꺼운 원통'; };
      return g;
    }
    var a = Ri, b = inp.shape === 'hemi' ? Ri : Ri / 2, arc = headArc(a, b);
    var Lc = Math.ceil(inp.LcF * Math.sqrt(Rm * t) / 10) * 10;
    g.a = a; g.b = b; g.arc = arc; g.Lc = Lc; g.Lreq = 5 * Math.sqrt(Rm * t); g.sMin = -Lc; g.sMax = arc.L; g.focus = [0]; g.kinks = [0];
    g.p = function (s) { if (s <= 0) return [Ri, s]; var q = arc.thAt(s); return [a * Math.cos(q), b * Math.sin(q)]; };
    g.n = function (s) { if (s <= 0) return [1, 0]; var q = arc.thAt(s), nr = Math.cos(q) / a, nz = Math.sin(q) / b, L = Math.hypot(nr, nz); return [nr / L, nz / L]; };
    g.th = function () { return t; };
    g.region = function (s) { return s < 0 ? '원통' : '헤드'; };
    return g;
  }
  function outerPt(g, s) { var p = g.p(s), n = g.n(s), h = g.th(s); return [p[0] + h * n[0], p[1] + h * n[1]]; }

  /* ---------- mesh: structured 8-node serendipity, xi through thickness, eta along s ---------- */
  function stations(g, inp, nt) {
    var tmin = g.shape === 'taper' ? g.t1 : g.t, h0 = tmin / nt, hmax = inp.hmaxF * h0;
    var f = g.focus.length ? g.focus : [];
    function h(s) { var d = Infinity; f.forEach(function (q) { d = Math.min(d, Math.abs(s - q)); }); if (!f.length) d = 0; return Math.min(hmax, h0 + inp.grow * d); }
    var brk = [g.sMin].concat(g.kinks.filter(function (k) { return k > g.sMin && k < g.sMax; })).concat([g.sMax]);
    var S = [g.sMin];
    for (var k = 0; k < brk.length - 1; k++) {
      var a = brk[k], b = brk[k + 1], pts = [a], s = a;
      while (s < b - 1e-9) { s += h(s + 0.5 * h(s)); pts.push(Math.min(s, b)); }
      var n = Math.max(1, pts.length - 1); if (pts.length > 2 && b - pts[pts.length - 2] < 0.3 * h(b)) n--; // merge sliver
      // re-map to keep grading but end exactly at b
      var raw = pts.slice(0, n + 1); raw[n] = b; var sc = (b - a) / (raw[n - 0] - a || 1);
      for (var i = 1; i <= n; i++) S.push(a + (raw[i] - a) * sc);
      if (pts.length - 1 < 1) S.push(b);
    }
    return S;
  }
  function buildMesh(inp, ntOverride) {
    var g = makeGeom(inp), nt = ntOverride || inp.nt, S = stations(g, inp, nt);
    var ne = S.length - 1, NI = 2 * ne + 1, NJ = 2 * nt + 1;
    var sAt = []; for (var e = 0; e < ne; e++) { sAt.push(S[e], 0.5 * (S[e] + S[e + 1])); } sAt.push(S[ne]);
    var id = [], X = [], R = [], Z = [], nn = 0, nodeS = [], nodeJ = [];
    for (var i = 0; i < NI; i++) {
      id.push([]); var s = sAt[i], p = g.p(s), o = outerPt(g, s);
      for (var j = 0; j < NJ; j++) {
        if (i % 2 === 1 && j % 2 === 1) { id[i].push(-1); continue; }
        var f = j / (NJ - 1); R.push(p[0] + f * (o[0] - p[0])); Z.push(p[1] + f * (o[1] - p[1]));
        if (Math.abs(R[R.length - 1]) < 1e-9) R[R.length - 1] = 0;
        nodeS.push(s); nodeJ.push(j); id[i].push(nn++);
      }
    }
    var el = [];
    for (e = 0; e < ne; e++) for (var k = 0; k < nt; k++) {
      var i0 = 2 * e, j0 = 2 * k;
      el.push({ n: [id[i0][j0], id[i0][j0 + 2], id[i0 + 2][j0 + 2], id[i0 + 2][j0], id[i0][j0 + 1], id[i0 + 1][j0 + 2], id[i0 + 2][j0 + 1], id[i0 + 1][j0]],
        e: e, k: k, s0: S[e], s1: S[e + 1] });
    }
    return { g: g, nt: nt, S: S, ne: ne, NI: NI, NJ: NJ, id: id, R: R, Z: Z, nn: nn, el: el, nodeS: nodeS, nodeJ: nodeJ };
  }

  /* ---------- element ---------- */
  var XI = [-1, 1, 1, -1, 0, 1, 0, -1], ETA = [-1, -1, 1, 1, -1, 0, 1, 0];
  function shape(x, y) {
    var N = [], dx = [], dy = [];
    for (var i = 0; i < 4; i++) { var a = XI[i], b = ETA[i];
      N.push(0.25 * (1 + a * x) * (1 + b * y) * (a * x + b * y - 1));
      dx.push(0.25 * a * (1 + b * y) * (2 * a * x + b * y)); dy.push(0.25 * b * (1 + a * x) * (a * x + 2 * b * y)); }
    for (i = 4; i < 8; i++) { a = XI[i]; b = ETA[i];
      if (a === 0) { N.push(0.5 * (1 - x * x) * (1 + b * y)); dx.push(-x * (1 + b * y)); dy.push(0.5 * b * (1 - x * x)); }
      else { N.push(0.5 * (1 + a * x) * (1 - y * y)); dx.push(0.5 * a * (1 - y * y)); dy.push(-y * (1 + a * x)); } }
    return { N: N, dx: dx, dy: dy };
  }
  function Dmat(E, nu) { var c = E / ((1 + nu) * (1 - 2 * nu)); return [[c * (1 - nu), c * nu, c * nu, 0], [c * nu, c * (1 - nu), c * nu, 0], [c * nu, c * nu, c * (1 - nu), 0], [0, 0, 0, c * (1 - 2 * nu) / 2]]; }
  // B (4x16) at natural point; strain order [er, ez, eth, grz]
  function Bmat(M, en, x, y) {
    var sh = shape(x, y), r = 0, z = 0, J11 = 0, J12 = 0, J21 = 0, J22 = 0;
    for (var i = 0; i < 8; i++) { var q = en[i]; r += sh.N[i] * M.R[q]; z += sh.N[i] * M.Z[q];
      J11 += sh.dx[i] * M.R[q]; J12 += sh.dx[i] * M.Z[q]; J21 += sh.dy[i] * M.R[q]; J22 += sh.dy[i] * M.Z[q]; }
    var det = J11 * J22 - J12 * J21, B = [[], [], [], []];
    for (i = 0; i < 8; i++) {
      var dr = (J22 * sh.dx[i] - J12 * sh.dy[i]) / det, dz = (-J21 * sh.dx[i] + J11 * sh.dy[i]) / det;
      var hoop = r > 1e-9 * M.g.Ri ? sh.N[i] / r : dr; // on axis: eth = dur/dr
      B[0].push(dr, 0); B[1].push(0, dz); B[2].push(hoop, 0); B[3].push(dz, dr);
    }
    return { B: B, r: r, z: z, det: det, N: sh.N };
  }
  var G3 = [[-Math.sqrt(0.6), 5 / 9], [0, 8 / 9], [Math.sqrt(0.6), 5 / 9]], G2 = [[-1 / Math.sqrt(3), 1], [1 / Math.sqrt(3), 1]];

  /* ---------- solve ---------- */
  function solve(inp, ntOverride) {
    var t0 = Date.now(), M = buildMesh(inp, ntOverride), D = Dmat(inp.E, inp.nu), nd = 2 * M.nn, g = M.g;
    var hb = 0; M.el.forEach(function (e) { var mn = Infinity, mx = -1; e.n.forEach(function (q) { mn = Math.min(mn, q); mx = Math.max(mx, q); }); hb = Math.max(hb, 2 * (mx - mn) + 1); });
    var W = hb + 1, K = new Float64Array(nd * W), F = new Float64Array(nd);
    var GP = inp.integ === 'reduced' ? G2 : G3;
    M.el.forEach(function (e) {
      var ke = []; for (var a = 0; a < 16; a++) { ke.push(new Float64Array(16)); }
      GP.forEach(function (gx) { GP.forEach(function (gy) {
        var b = Bmat(M, e.n, gx[0], gy[0]), w = gx[1] * gy[1] * b.r * b.det, DB = [];
        for (var p = 0; p < 4; p++) { DB.push(new Float64Array(16)); for (var c = 0; c < 16; c++) { var v = 0; for (var q = 0; q < 4; q++) v += D[p][q] * b.B[q][c]; DB[p][c] = v; } }
        for (var i = 0; i < 16; i++) for (var j = i; j < 16; j++) { var v2 = 0; for (p = 0; p < 4; p++) v2 += b.B[p][i] * DB[p][j]; ke[i][j] += w * v2; }
      }); });
      var dof = []; e.n.forEach(function (q) { dof.push(2 * q, 2 * q + 1); });
      for (var i = 0; i < 16; i++) for (var j = i; j < 16; j++) { var I = dof[i], J = dof[j], v = ke[i][j]; if (I <= J) K[I * W + (J - I)] += v; else K[J * W + (I - J)] += v; }
    });
    // inner pressure on xi=-1 face (nodes 1,8,4 -> idx 0,7,3), traction p*(tz,-tr) where (tr,tz)=dX/deta
    var P = inp.P;
    M.el.forEach(function (e) {
      if (e.k !== 0) return; var loc = [0, 7, 3];
      G3.forEach(function (gp) {
        var y = gp[0], Ne = [y * (y - 1) / 2, 1 - y * y, y * (y + 1) / 2], dN = [y - 0.5, -2 * y, y + 0.5], r = 0, tr = 0, tz = 0;
        for (var m = 0; m < 3; m++) { var q = e.n[loc[m]]; r += Ne[m] * M.R[q]; tr += dN[m] * M.R[q]; tz += dN[m] * M.Z[q]; }
        for (m = 0; m < 3; m++) { q = e.n[loc[m]]; F[2 * q] += gp[1] * Ne[m] * P * tz * r; F[2 * q + 1] += gp[1] * Ne[m] * P * (-tr) * r; }
      });
    });
    // closed-end axial traction on last station (eta=+1 face, nodes 4,7,3 -> idx 3,6,2)
    var Ro = g.shape === 'taper' ? g.Ri + g.t2 : g.Ri + g.t, qEnd = P * g.Ri * g.Ri / (Ro * Ro - g.Ri * g.Ri);
    var closed = (g.shape === 'taper') || (g.shape === 'cyl' && inp.endBC === 'closedEnd');
    if (closed) M.el.forEach(function (e) {
      if (e.e !== M.ne - 1) return; var loc = [3, 6, 2];
      G3.forEach(function (gp) {
        var x = gp[0], Ne = [x * (x - 1) / 2, 1 - x * x, x * (x + 1) / 2], dN = [x - 0.5, -2 * x, x + 0.5], r = 0, tr = 0, tz = 0;
        for (var m = 0; m < 3; m++) { var q = e.n[loc[m]]; r += Ne[m] * M.R[q]; tr += dN[m] * M.R[q]; tz += dN[m] * M.Z[q]; }
        var L = Math.hypot(tr, tz); for (m = 0; m < 3; m++) { q = e.n[loc[m]]; F[2 * q + 1] += gp[1] * Ne[m] * qEnd * r * L; }
      });
    });
    // boundary conditions
    var fix = new Uint8Array(nd), bcText = [];
    for (var j = 0; j < M.NJ; j++) { var q0 = M.id[0][j]; if (q0 >= 0) fix[2 * q0 + 1] = 1; }
    bcText.push('s = ' + g.sMin.toFixed(1) + ' mm 단면: u_z = 0 (' + (g.shape === 'cyl' ? '평면변형 끝단' : g.shape === 'taper' ? '얇은 쪽 끝, symmetry plane' : '원통 끝, 대칭면 symmetry plane') + ')');
    if (g.shape === 'cyl' && !closed) { for (j = 0; j < M.NJ; j++) { q0 = M.id[M.NI - 1][j]; if (q0 >= 0) fix[2 * q0 + 1] = 1; } bcText.push('s = ' + g.sMax.toFixed(1) + ' mm 단면: u_z = 0 (평면변형)'); }
    if (closed) bcText.push('s = ' + g.sMax.toFixed(1) + ' mm 끝면: closed-end 축하중 q = P·Ri²/(Ro²−Ri²) = ' + qEnd.toFixed(4) + ' MPa');
    if (g.shape === 'hemi' || g.shape === 'ell21') { for (j = 0; j < M.NJ; j++) { q0 = M.id[M.NI - 1][j]; if (q0 >= 0) fix[2 * q0] = 1; } bcText.push('헤드 정점(축 위, r = 0): u_r = 0'); }
    bcText.push('내면: 내압 P = ' + P + ' MPa, surface traction(일관 절점력, r 가중)');
    var Kc = new Float64Array(K); // copy for reactions
    for (var c = 0; c < nd; c++) if (fix[c]) {
      for (var k = 1; k < W && c + k < nd; k++) K[c * W + k] = 0;
      for (k = 1; k < W && c - k >= 0; k++) K[(c - k) * W + k] = 0;
      K[c * W] = 1; F[c] = 0;
    }
    var Fapp = new Float64Array(F);
    // banded LDL^T-free Cholesky
    for (var i = 0; i < nd; i++) {
      var dii = K[i * W]; for (k = 1; k < W && i - k >= 0; k++) { var lik = K[(i - k) * W + k]; dii -= lik * lik; }
      if (!(dii > 0)) throw new Error('강성행렬이 양정치가 아님 (dof ' + i + ')');
      dii = Math.sqrt(dii); K[i * W] = dii;
      for (var jj = 1; jj < W && i + jj < nd; jj++) {
        var v = K[i * W + jj]; // A(i, i+jj)
        for (k = 1; k < W - jj && i - k >= 0; k++) v -= K[(i - k) * W + k] * K[(i - k) * W + k + jj];
        K[i * W + jj] = v / dii;
      }
    }
    var u = new Float64Array(F);
    for (i = 0; i < nd; i++) { var s = u[i]; for (k = 1; k < W && i - k >= 0; k++) s -= K[(i - k) * W + k] * u[i - k]; u[i] = s / K[i * W]; }
    for (i = nd - 1; i >= 0; i--) { s = u[i]; for (k = 1; k < W && i + k < nd; k++) s -= K[i * W + k] * u[i + k]; u[i] = s / K[i * W]; }
    // reactions = Kc u - Fext at fixed dofs (Fext there = original load)
    var RzSum = 0, FzApp = 0;
    for (i = 0; i < nd; i++) { if (i % 2) FzApp += Fapp[i]; }
    for (c = 0; c < nd; c++) if (fix[c] && c % 2 === 1) {
      var Ku = 0; for (k = 0; k < W; k++) { if (c + k < nd) Ku += Kc[c * W + k] * u[c + k]; if (k > 0 && c - k >= 0) Ku += Kc[(c - k) * W + k] * u[c - k]; }
      RzSum += Ku;
    }
    // total applied axial load from pressure (exact, per radian): projected area
    var res = { M: M, u: u, D: D, inp: inp, g: g, fix: fix, bcText: bcText, qEnd: qEnd, closed: closed, nd: nd, hb: hb,
      reactZ: RzSum * 2 * PI, time: Date.now() - t0 };
    res.nodal = nodalStress(res);
    return res;
  }

  /* ---------- stress ---------- */
  function stressAt(res, e, x, y) {
    var b = Bmat(res.M, e.n, x, y), u = res.u, eps = [0, 0, 0, 0];
    for (var i = 0; i < 8; i++) { var q = e.n[i]; for (var p = 0; p < 4; p++) eps[p] += b.B[p][2 * i] * u[2 * q] + b.B[p][2 * i + 1] * u[2 * q + 1]; }
    var s = [0, 0, 0, 0]; for (p = 0; p < 4; p++) for (var k = 0; k < 4; k++) s[p] += res.D[p][k] * eps[k];
    return { s: s, r: b.r, z: b.z };
  }
  function nodalStress(res) { // direct evaluation at element nodes, then average
    var M = res.M, acc = new Float64Array(M.nn * 4), cnt = new Float64Array(M.nn);
    M.el.forEach(function (e) { for (var i = 0; i < 8; i++) { var st = stressAt(res, e, XI[i], ETA[i]).s, q = e.n[i]; for (var p = 0; p < 4; p++) acc[4 * q + p] += st[p]; cnt[q]++; } });
    for (var q = 0; q < M.nn; q++) for (var p = 0; p < 4; p++) acc[4 * q + p] /= cnt[q];
    return acc;
  }
  /* inner (j=0) / outer (j=NJ-1) surface along s: nodal displacement + nodal-averaged stress in the surface's own frame.
     tangent from neighbouring nodes of the same row (works for curved head and sloped taper face); n = outward normal. */
  function surface(res) {
    var M = res.M, N = res.nodal, u = res.u, out = [];
    function at(i, j) {
      var q = M.id[i][j], ia = M.id[Math.max(0, i - 1)][j], ib = M.id[Math.min(M.NI - 1, i + 1)][j];
      var tr = M.R[ib] - M.R[ia], tz = M.Z[ib] - M.Z[ia], L = Math.hypot(tr, tz) || 1, m = [tr / L, tz / L], n = [m[1], -m[0]];
      if (j === 0 || res.g.shape !== 'taper') { n = res.g.n(M.nodeS[q]); m = [-n[1], n[0]]; } // offset of a smooth curve keeps its normal; taper outer: chord normal (kinks at s = 0, Lt)
      var a = N[4 * q], b = N[4 * q + 1], c = N[4 * q + 2], d = N[4 * q + 3], ur = u[2 * q], uz = u[2 * q + 1];
      return { r: M.R[q], z: M.Z[q], ur: ur, uz: uz, un: ur * n[0] + uz * n[1], umag: Math.hypot(ur, uz),
        sm: a * m[0] * m[0] + b * m[1] * m[1] + 2 * d * m[0] * m[1], sh: c, sn: a * n[0] * n[0] + b * n[1] * n[1] + 2 * d * n[0] * n[1], SI: tresca(a, b, c, d) };
    }
    for (var i = 0; i < M.NI; i++) out.push({ s: M.nodeS[M.id[i][0]], i: at(i, 0), o: at(i, M.NJ - 1) });
    return out;
  }
  function tresca(sr, sz, sth, trz) { var c = (sr + sz) / 2, rad = Math.hypot((sr - sz) / 2, trz), a = c + rad, b = c - rad; return Math.max(Math.abs(a - b), Math.abs(a - sth), Math.abs(b - sth)); }
  function locate(res, r, z) { // find element & natural coords
    var M = res.M, best = null;
    for (var k = 0; k < M.el.length; k++) {
      var e = M.el[k], mnr = Infinity, mxr = -Infinity, mnz = Infinity, mxz = -Infinity;
      e.n.forEach(function (q) { mnr = Math.min(mnr, M.R[q]); mxr = Math.max(mxr, M.R[q]); mnz = Math.min(mnz, M.Z[q]); mxz = Math.max(mxz, M.Z[q]); });
      var tol = 1e-6 * (M.g.Ri + M.g.t) + 0.02 * Math.max(mxr - mnr, mxz - mnz);
      if (r < mnr - tol || r > mxr + tol || z < mnz - tol || z > mxz + tol) continue;
      var x = 0, y = 0;
      for (var it = 0; it < 30; it++) {
        var sh = shape(x, y), rr = 0, zz = 0, J11 = 0, J12 = 0, J21 = 0, J22 = 0;
        for (var i = 0; i < 8; i++) { var q = e.n[i]; rr += sh.N[i] * M.R[q]; zz += sh.N[i] * M.Z[q]; J11 += sh.dx[i] * M.R[q]; J12 += sh.dx[i] * M.Z[q]; J21 += sh.dy[i] * M.R[q]; J22 += sh.dy[i] * M.Z[q]; }
        var fr = rr - r, fz = zz - z, det = J11 * J22 - J12 * J21;
        var dx = (J22 * fr - J21 * fz) / det, dy = (-J12 * fr + J11 * fz) / det; x -= dx; y -= dy;
        if (Math.abs(dx) + Math.abs(dy) < 1e-12) break;
      }
      var out = Math.max(Math.abs(x), Math.abs(y));
      if (out <= 1 + 1e-7) return { e: e, x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
      if (!best || out < best.out) best = { e: e, x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), out: out };
    }
    if (best && best.out < 1.05) return best;
    throw new Error('점 (' + r.toFixed(3) + ', ' + z.toFixed(3) + ')이 메쉬 밖에 있습니다');
  }
  function stressRZ(res, r, z) { var L = locate(res, r, z); return stressAt(res, L.e, L.x, L.y).s; }

  /* ---------- SCL ---------- */
  function sclEnds(res, sc) { // returns {s, A:[r,z], B:[r,z]}
    var g = res.g;
    if (sc.mode === 'rz') return { s: null, A: [sc.ri, sc.zi], B: [sc.ro, sc.zo] };
    var s0 = sc.mode === 'crown' ? g.sMax : sc.s, s = Math.max(g.sMin, Math.min(g.sMax, s0));
    return { s: s, A: g.p(s), B: outerPt(g, s), clamped: s !== s0 ? s0 : null };
  }
  function sToNearest(g, r, z) { // s of inner point nearest to (r,z)
    var best = g.sMin, bd = Infinity, N = 2000;
    for (var i = 0; i <= N; i++) { var s = g.sMin + (g.sMax - g.sMin) * i / N, p = g.p(s), d = Math.hypot(p[0] - r, p[1] - z); if (d < bd) { bd = d; best = s; } }
    var h = (g.sMax - g.sMin) / N; for (var k = 0; k < 40; k++) { h /= 2; [best - h, best + h].forEach(function (s) { if (s < g.sMin || s > g.sMax) return; var p = g.p(s), d = Math.hypot(p[0] - r, p[1] - z); if (d < bd) { bd = d; best = s; } }); }
    return { s: best, dist: bd };
  }
  /* Annex 5-A stress integration (flat-plate): local n (through-thickness), m (meridional), h (hoop) */
  function linearize(res, A, B, npts) {
    npts = npts || 51; if (npts % 2 === 0) npts++;
    var dr = B[0] - A[0], dz = B[1] - A[1], T = Math.hypot(dr, dz), n = [dr / T, dz / T], m = [-n[1], n[0]];
    var xs = [], comp = { n: [], m: [], h: [], nm: [] }, raw = [];
    for (var i = 0; i < npts; i++) {
      var f = i / (npts - 1), r = A[0] + f * dr, z = A[1] + f * dz, s = stressRZ(res, r, z);
      var snn = s[0] * n[0] * n[0] + s[1] * n[1] * n[1] + 2 * s[3] * n[0] * n[1];
      var smm = s[0] * m[0] * m[0] + s[1] * m[1] * m[1] + 2 * s[3] * m[0] * m[1];
      var snm = (s[0] - s[1]) * 0 + s[0] * n[0] * m[0] + s[1] * n[1] * m[1] + s[3] * (n[0] * m[1] + n[1] * m[0]);
      xs.push(f * T); comp.n.push(snn); comp.m.push(smm); comp.h.push(s[2]); comp.nm.push(snm); raw.push({ r: r, z: z, s: s });
    }
    var h = T / (npts - 1);
    function simp(arr) { var S = arr[0] + arr[npts - 1]; for (var i = 1; i < npts - 1; i++) S += (i % 2 ? 4 : 2) * arr[i]; return S * h / 3; }
    var mem = {}, ben = {}, tot = {};
    ['n', 'm', 'h', 'nm'].forEach(function (k) {
      mem[k] = simp(comp[k]) / T;
      ben[k] = (k === 'm' || k === 'h') ? 6 / (T * T) * simp(comp[k].map(function (v, i) { return v * (T / 2 - xs[i]); })) : 0; // value at inner surface
      tot[k] = { i: comp[k][0], o: comp[k][npts - 1] };
    });
    function SI(sn, sm, sh, snm) { return tresca(sn, sm, sh, snm); }
    var out = { T: T, n: n, m: m, xs: xs, comp: comp, raw: raw, mem: mem, ben: ben, tot: tot };
    out.SI_m = SI(mem.n, mem.m, mem.h, mem.nm);
    out.SI_mb_i = SI(mem.n, mem.m + ben.m, mem.h + ben.h, mem.nm);
    out.SI_mb_o = SI(mem.n, mem.m - ben.m, mem.h - ben.h, mem.nm);
    out.SI_mb = Math.max(out.SI_mb_i, out.SI_mb_o);
    out.SI_tot_i = SI(tot.n.i, tot.m.i, tot.h.i, tot.nm.i); out.SI_tot_o = SI(tot.n.o, tot.m.o, tot.h.o, tot.nm.o);
    out.peak = { i: {}, o: {} };
    ['n', 'm', 'h', 'nm'].forEach(function (k) { out.peak.i[k] = tot[k].i - mem[k] - ben[k]; out.peak.o[k] = tot[k].o - mem[k] + ben[k]; });
    out.SI_F_i = SI(out.peak.i.n, out.peak.i.m, out.peak.i.h, out.peak.i.nm); out.SI_F_o = SI(out.peak.o.n, out.peak.o.m, out.peak.o.h, out.peak.o.nm);
    out.SI_tot = Math.max(out.SI_tot_i, out.SI_tot_o); out.SI_F = Math.max(out.SI_F_i, out.SI_F_o);
    // cylindrical-component view (r, z, theta) — same flat-plate rule applied in global r/z for straight walls
    return out;
  }
  function scanSI(res, s0, s1, N, npts) { // bonus: SI_mb along s
    var g = res.g, pts = []; s0 = Math.max(g.sMin, s0); s1 = Math.min(g.sMax, s1);
    if (!(s1 > s0)) throw new Error('hot spot 탐색 구간이 모델 범위(s = ' + g.sMin.toFixed(1) + ' ~ ' + g.sMax.toFixed(1) + ' mm)와 겹치지 않습니다');
    for (var i = 0; i <= N; i++) { var s = s0 + (s1 - s0) * i / N, L = linearize(res, g.p(s), outerPt(g, s), npts || 31); pts.push({ s: s, SI_m: L.SI_m, SI_mb: L.SI_mb, SI_tot: L.SI_tot }); }
    var k = 0; pts.forEach(function (p, i) { if (p.SI_mb > pts[k].SI_mb) k = i; });
    // golden refine around max
    var a = pts[Math.max(0, k - 1)].s, b = pts[Math.min(N, k + 1)].s, fn = function (s) { return linearize(res, g.p(s), outerPt(g, s), npts || 31).SI_mb; };
    for (var it = 0; it < 30; it++) { var c1 = b - 0.618 * (b - a), c2 = a + 0.618 * (b - a); if (fn(c1) > fn(c2)) b = c2; else a = c1; }
    return { pts: pts, sMax: 0.5 * (a + b), SImax: fn(0.5 * (a + b)) };
  }

  /* ---------- classification & assessment (NB-3221..3222) ---------- */
  var BASIS = {
    Pm: 'NB-3217-1: 불연속부에서 먼 셸 — 일반 1차 막응력 P_m',
    PL: 'NB-3217-1: 헤드–셸 접합부·너클·두께천이 — 국부 1차 막응력 P_L',
    PmCrown: 'NB-3217-1: 접시형 헤드 crown, 내압 — 일반 1차 막응력 P_m',
    Pb: 'NB-3217-1: 접시형 헤드 crown, 압력에 의한 굽힘 — 1차 굽힘 P_b',
    Q: 'NB-3217-1: 불연속부·두께 방향 구배에 의한 굽힘 — 2차 응력 Q'
  };
  function assess(L, sc, Sm) {
    var rows = [], mem = sc.mem || 'Pm', ben = sc.ben || 'Q';
    function row(lab, val, lim) { rows.push({ label: lab, val: val, lim: lim, margin: lim / val - 1, ok: val <= lim + 1e-9 }); }
    row(mem === 'Pm' ? 'P_m ≤ S_m' : 'P_L ≤ 1.5 S_m', L.SI_m, mem === 'Pm' ? Sm : 1.5 * Sm);
    if (ben === 'Pb') row((mem === 'Pm' ? 'P_m' : 'P_L') + ' + P_b ≤ 1.5 S_m', L.SI_mb, 1.5 * Sm);
    row('P + Q 범위 ≤ 3 S_m (0 ↔ P)', L.SI_mb, 3 * Sm);
    return rows;
  }

  /* ---------- Lamé ---------- */
  function lame(Ri, Ro, P, nu, end) {
    var A = P * Ri * Ri / (Ro * Ro - Ri * Ri), B = A * Ro * Ro;
    return { A: A, B: B, sr: function (r) { return A - B / (r * r); }, sth: function (r) { return A + B / (r * r); }, sz: function () { return end === 'closedEnd' ? A : 2 * nu * A; },
      ur: function (r, Em) { var sz = end === 'closedEnd' ? A : 2 * nu * A; return r / Em * (A + B / (r * r) - nu * (A - B / (r * r) + sz)); } }; // u_r = r·ε_θ
  }
  function lameLin(Ri, Ro, P, nu, end) { // exact membrane/bending (flat-plate rule on r-line), 20000-pt Simpson
    var Lm = lame(Ri, Ro, P, nu, end), T = Ro - Ri, N = 20000, h = T / N, o = {};
    [['sr', Lm.sr], ['sth', Lm.sth], ['sz', Lm.sz]].forEach(function (p) {
      var S0 = 0, S1 = 0; for (var i = 0; i <= N; i++) { var x = i * h, w = (i === 0 || i === N) ? 1 : (i % 2 ? 4 : 2), v = p[1](Ri + x); S0 += w * v; S1 += w * v * (T / 2 - x); }
      o[p[0]] = { m: S0 * h / 3 / T, b: 6 / (T * T) * S1 * h / 3, i: p[1](Ri), o: p[1](Ro) };
    });
    return o;
  }

  /* ---------- checks ---------- */
  function axialForce(res, s) { // integrate sigma_z * 2 pi r over a cylindrical section at s (straight wall)
    var g = res.g, A = g.p(s), B = outerPt(g, s), N = 201, h = (B[0] - A[0]) / (N - 1), S = 0;
    for (var i = 0; i < N; i++) { var r = A[0] + i * h, w = (i === 0 || i === N - 1) ? 1 : (i % 2 ? 4 : 2); S += w * stressRZ(res, r, A[1])[1] * 2 * PI * r; }
    return S * h / 3;
  }
  function expectedAxial(res) {
    var g = res.g, inp = res.inp;
    if (g.shape === 'cyl' && inp.endBC !== 'closedEnd') { var Ro = g.Ri + g.t, A = inp.P * g.Ri * g.Ri / (Ro * Ro - g.Ri * g.Ri); return 2 * inp.nu * A * PI * (Ro * Ro - g.Ri * g.Ri); }
    return inp.P * PI * g.Ri * g.Ri;
  }

  /* ---------- Abaqus input ---------- */
  function abaqusInp(res, title) {
    var M = res.M, g = res.g, inp = res.inp, L = [];
    L.push('*Heading', '** ' + (title || 'axisymmetric vessel') + ' — generated by browser program (same mesh/BC/load)', '** units: mm, N, MPa');
    L.push('*Node'); for (var q = 0; q < M.nn; q++) L.push((q + 1) + ', ' + M.R[q].toFixed(6) + ', ' + M.Z[q].toFixed(6));
    L.push('*Element, type=' + (inp.integ === 'reduced' ? 'CAX8R' : 'CAX8'));
    M.el.forEach(function (e, k) { L.push((k + 1) + ', ' + e.n.map(function (n) { return n + 1; }).join(', ')); });
    L.push('*Elset, elset=ALL, generate', '1, ' + M.el.length + ', 1');
    var inner = [], last = [], first = []; M.el.forEach(function (e, k) { if (e.k === 0) inner.push(k + 1); if (e.e === M.ne - 1) last.push(k + 1); if (e.e === 0) first.push(k + 1); });
    function chunk(a) { var o = []; for (var i = 0; i < a.length; i += 16) o.push(a.slice(i, i + 16).join(', ')); return o; }
    L.push('*Elset, elset=E_INNER'); L.push.apply(L, chunk(inner));
    L.push('*Surface, type=ELEMENT, name=S_INNER', 'E_INNER, S4');
    var n0 = [], n1 = []; for (var j = 0; j < M.NJ; j++) { if (M.id[0][j] >= 0) n0.push(M.id[0][j] + 1); if (M.id[M.NI - 1][j] >= 0) n1.push(M.id[M.NI - 1][j] + 1); }
    L.push('*Nset, nset=N_START'); L.push.apply(L, chunk(n0)); L.push('*Nset, nset=N_END'); L.push.apply(L, chunk(n1));
    if (res.closed) { L.push('*Elset, elset=E_END'); L.push.apply(L, chunk(last)); L.push('*Surface, type=ELEMENT, name=S_END', 'E_END, S3'); }
    L.push('*Solid Section, elset=ALL, material=STEEL', ',', '*Material, name=STEEL', '*Elastic', inp.E + ', ' + inp.nu);
    L.push('*Boundary', 'N_START, 2, 2');
    if (g.shape === 'hemi' || g.shape === 'ell21') L.push('N_END, 1, 1');
    if (g.shape === 'cyl' && !res.closed) L.push('N_END, 2, 2');
    L.push('*Step, name=PRESSURE', '*Static', '*Dsload', 'S_INNER, P, ' + inp.P);
    if (res.closed) L.push('S_END, P, ' + (-res.qEnd).toFixed(6));
    L.push('*Output, field', '*Node Output', 'U, RF', '*Element Output', 'S', '*End Step');
    return L.join('\n') + '\n';
  }

  return { defaults: defaults, preset: preset, makeGeom: makeGeom, outerPt: outerPt, buildMesh: buildMesh, solve: solve, stressRZ: stressRZ, locate: locate,
    tresca: tresca, surface: surface, sclEnds: sclEnds, sToNearest: sToNearest, linearize: linearize, scanSI: scanSI, assess: assess, BASIS: BASIS,
    lame: lame, lameLin: lameLin, axialForce: axialForce, expectedAxial: expectedAxial, abaqusInp: abaqusInp, shape: shape, XI: XI, ETA: ETA };
})();
if (typeof module !== 'undefined') module.exports = ENG;
