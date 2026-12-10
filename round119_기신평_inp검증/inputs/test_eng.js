// Node check of ENG: verification model vs Lamé, axial force, equilibrium, mesh convergence, own problem.
const E = require('./eng.js');
const pct = (a, b) => (Math.abs(b) > 1e-9 ? (a / b - 1) * 100 : NaN);
let fails = 0; const ok = (c, msg) => { console.log((c ? 'PASS ' : 'FAIL ') + msg); if (!c) fails++; };

for (const end of ['planeStrain', 'closedEnd']) {
  const inp = Object.assign(E.preset('verify'), { endBC: end });
  const res = E.solve(inp);
  const L = E.linearize(res, [100, 25], [150, 25], 101);
  const X = E.lameLin(100, 150, 10, 0.3, end);
  console.log(`\n== 검증모델 ${end}: nodes ${res.M.nn}, dof ${res.nd}, hb ${res.hb}, ${res.time} ms`);
  const scale = X.sth.m;
  const cmp = (lab, a, b) => { const d = Math.abs(b) > 1e-6 * scale ? Math.abs(a / b - 1) : Math.abs(a - b) / scale; ok(d <= 0.01, `${lab}: FE ${a.toFixed(4)} / Lamé ${b.toFixed(4)} MPa (차이 ${(d * 100).toFixed(4)}%${Math.abs(b) > 1e-6 * scale ? '' : ' of σθ_m'})`); };
  cmp('σθ membrane', L.mem.h, X.sth.m); cmp('σθ bending', L.ben.h, X.sth.b);
  cmp('σr membrane', L.mem.n, X.sr.m);
  cmp('σz membrane', L.mem.m, X.sz.m); cmp('σz bending', L.ben.m, X.sz.b);
  cmp('σθ 내면 total', L.tot.h.i, X.sth.i); cmp('σr 내면 total', L.tot.n.i, X.sr.i);
  const Fz = E.axialForce(res, 25), Fx = E.expectedAxial(res);
  ok(Math.abs(Fz / Fx - 1) < 0.01, `축력 ∫σz2πr dr = ${Fz.toFixed(1)} N vs ${Fx.toFixed(1)} N (${pct(Fz, Fx).toFixed(4)}%)`);
  const Sf = E.surface(res), Lm = E.lame(100, 150, 10, 0.3, end), mid = Sf[Sf.length >> 1];
  ok(Math.abs(mid.i.ur / Lm.ur(100, 200000) - 1) < 0.01, `내면 u_r = ${mid.i.ur.toExponential(5)} vs Lamé ${Lm.ur(100, 200000).toExponential(5)} mm (${pct(mid.i.ur, Lm.ur(100, 200000)).toFixed(4)}%)`);
  ok(Math.abs(mid.o.ur / Lm.ur(150, 200000) - 1) < 0.01, `외면 u_r = ${mid.o.ur.toExponential(5)} vs Lamé ${Lm.ur(150, 200000).toExponential(5)} mm (${pct(mid.o.ur, Lm.ur(150, 200000)).toFixed(4)}%)`);
  ok(Math.abs(mid.i.sh / Lm.sth(100) - 1) < 0.01 && Math.abs(mid.i.sm - Lm.sz()) < 0.01 * Lm.sth(100), `표면 추출 내면 σθ ${mid.i.sh.toFixed(3)} (Lamé ${Lm.sth(100).toFixed(3)}), σ_m(=σz) ${mid.i.sm.toFixed(3)} (Lamé ${Lm.sz().toFixed(3)})`);
  console.log(`  반력합 Rz = ${res.reactZ.toFixed(1)} N, SI_m ${L.SI_m.toFixed(3)}, SI_mb ${L.SI_mb.toFixed(3)} MPa`);
}

// own problem: digit 4
const inp = E.preset('mine');
const res = E.solve(inp);
console.log(`\n== 본인문제 2:1 헤드 Ri600 t40 P7: nodes ${res.M.nn}, dof ${res.nd}, hb ${res.hb}, ${res.time} ms, Lc ${res.g.Lc} (≥ ${res.g.Lreq.toFixed(1)}), head arc ${res.g.sMax.toFixed(2)}`);
res.bcText.forEach(t => console.log('  BC: ' + t));
const Fz = E.axialForce(res, -400), Fx = E.expectedAxial(res);
ok(Math.abs(Fz / Fx - 1) < 0.01, `원통 단면 축력 ${Fz.toFixed(0)} N vs PπRi² ${Fx.toFixed(0)} N (${pct(Fz, Fx).toFixed(4)}%)`);
ok(Math.abs(-res.reactZ / Fx - 1) < 0.01, `대칭면 반력 ${(-res.reactZ).toFixed(0)} N vs PπRi² (${pct(-res.reactZ, Fx).toFixed(4)}%)`);
{ const Sf = E.surface(res), far = Sf[0], Lm = E.lame(600, 640, 7, 0.3, 'closedEnd'), um = Math.max(...Sf.map(p => Math.max(p.i.umag, p.o.umag)));
  ok(Math.abs(far.i.ur / Lm.ur(600, 200000) - 1) < 0.01, `원통 원거리(대칭면) 내면 u_r ${far.i.ur.toFixed(5)} vs closed-end Lamé ${Lm.ur(600, 200000).toFixed(5)} mm (${pct(far.i.ur, Lm.ur(600, 200000)).toFixed(3)}%)`);
  console.log(`  최대 |u| = ${um.toFixed(5)} mm, crown u_z(내면) = ${Sf[Sf.length - 1].i.uz.toFixed(5)} mm, s=0 내면 u_r = ${Sf.find(p => Math.abs(p.s) < 1e-9).i.ur.toFixed(5)} mm`); }
const scan = E.scanSI(res, -200, 400, 60);
console.log(`  hot spot 자동탐색: s = ${scan.sMax.toFixed(2)} mm, SI_mb = ${scan.SImax.toFixed(2)} MPa`);
const Rm = 620;
for (const sc of inp.scl) {
  if (sc.mode === 'auto') sc.s = scan.sMax;
  const en = E.sclEnds(res, sc), L = E.linearize(res, en.A, en.B, 51);
  const A = E.assess(L, sc, inp.Sm);
  console.log(`  ${sc.name}: s=${en.s.toFixed(1)} A(${en.A.map(v => v.toFixed(2))}) B(${en.B.map(v => v.toFixed(2))}) | m: θ ${L.mem.h.toFixed(2)} m ${L.mem.m.toFixed(2)} n ${L.mem.n.toFixed(2)} | b: θ ${L.ben.h.toFixed(2)} m ${L.ben.m.toFixed(2)} | SI_m ${L.SI_m.toFixed(2)} SI_mb ${L.SI_mb.toFixed(2)} SI_tot ${L.SI_tot.toFixed(2)} | ` +
    A.map(r => `${r.label}: ${r.val.toFixed(1)}/${r.lim.toFixed(1)} ${r.ok ? 'OK' : 'NG'}`).join('; '));
}
console.log(`  참고: 원통 막 PR/t = ${(7 * 620 / 40).toFixed(2)}, 2:1 crown 막 ≈ P(a²/b)/(2t) = ${(7 * 1200 / 80).toFixed(2)} MPa`);

// convergence
const levels = [2, 4, 8].map(nt => {
  const r = E.solve(Object.assign(E.preset('mine'), { nt }));
  const out = inp.scl.map(sc => { const en = E.sclEnds(r, sc); const L = E.linearize(r, en.A, en.B, 51); return [L.SI_m, L.SI_mb]; });
  return { nt, nd: r.nd, t: r.time, out };
});
levels.forEach(l => console.log(`  nt=${l.nt} dof ${l.nd} ${l.t}ms : ` + l.out.map(o => o.map(v => v.toFixed(2)).join('/')).join('  ')));
const a = levels[1].out, b = levels[2].out;
a.forEach((o, i) => ok(Math.abs(o[1] / b[i][1] - 1) <= 0.02 && Math.abs(o[0] / b[i][0] - 1) <= 0.02, `수렴 ${inp.scl[i].name}: nt4 vs nt8 SI_mb 차이 ${pct(o[1], b[i][1]).toFixed(3)}%, SI_m ${pct(o[0], b[i][0]).toFixed(3)}%`));
// regression: reported SCL values (round111) must not move
{ const ref = { 'A 원통 원거리': [109.50, 113.56], 'B 불연속부': [57.33, 89.36], 'C hot spot': [76.23, 148.48], 'D 헤드 crown': [106.34, 142.08], 'A2 Abaqus 절점 s=-490': [109.68, 113.73], 'C2 Abaqus 절점 s=77.9546': [75.94, 148.45] };
  for (const sc of inp.scl) { const en = E.sclEnds(res, sc), L = E.linearize(res, en.A, en.B, 51), r = ref[sc.name];
    ok(Math.abs(L.SI_m - r[0]) < 0.006 && Math.abs(L.SI_mb - r[1]) < 0.006, `회귀 ${sc.name}: SI_m ${L.SI_m.toFixed(2)} (기준 ${r[0]}), SI_mb ${L.SI_mb.toFixed(2)} (기준 ${r[1]})`); }
  ok(Math.abs(scan.sMax - 79.18) < 0.01, `회귀 hot spot s = ${scan.sMax.toFixed(2)} (기준 79.18)`);
  let thrown = false; try { E.scanSI(res, 2000, 3000, 10); } catch (e) { thrown = true; } ok(thrown, '모델 밖 탐색 구간은 오류');
  const Sf = E.surface(res), maxN = Math.max(...Sf.map(p => Math.abs(p.i.sn + 7))), maxO = Math.max(...Sf.map(p => Math.abs(p.o.sn)));
  console.log(`  표면 traction 잔차(n_t ${inp.nt}): 내면 max|σn+P| ${maxN.toFixed(3)} MPa, 외면 max|σn| ${maxO.toFixed(3)} MPa`); }
console.log(`\n${fails ? fails + ' FAIL' : 'ALL PASS'}`);
process.exitCode = fails ? 1 : 0;

// other shapes sanity
for (const sh of ['hemi', 'taper']) {
  const p = Object.assign(E.preset('mine'), sh === 'hemi' ? { shape: 'hemi', Ri: 600, t: 50, P: 12 } : { shape: 'taper', Ri: 600, t: 40, t2: 70, P: 10 });
  const r = E.solve(p);
  const sFar = r.g.sMin * 0.6, Fz = E.axialForce(r, sFar), Fx = E.expectedAxial(r);
  console.log(`\n== ${sh}: dof ${r.nd}, ${r.time} ms, s ${r.g.sMin}..${r.g.sMax.toFixed(1)}, 축력 차이 ${pct(Fz, Fx).toFixed(4)}%, 반력 차이 ${pct(-r.reactZ, Fx).toFixed(4)}%`);
  const end = E.sclEnds(r, { mode: 'crown' }), Le = E.linearize(r, end.A, end.B);
  const Lf = E.linearize(r, r.g.p(sFar), E.outerPt(r.g, sFar));
  console.log(`  far σθ_m ${Lf.mem.h.toFixed(2)} (PR/t≈${(p.P * (p.Ri + p.t / 2) / p.t).toFixed(2)}), 끝단 σθ_m ${Le.mem.h.toFixed(2)}` + (sh === 'hemi' ? ` (PR/2t≈${(p.P * (p.Ri + p.t / 2) / (2 * p.t)).toFixed(2)})` : ` (두꺼운쪽 PR/t2≈${(p.P * (p.Ri + p.t2 / 2) / p.t2).toFixed(2)})`));
  const sc = E.scanSI(r, -150, 250, 40); console.log(`  hot spot s=${sc.sMax.toFixed(1)} SI_mb ${sc.SImax.toFixed(2)}`);
}
