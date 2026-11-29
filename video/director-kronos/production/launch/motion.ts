// Motion Showvideo – die abgenommenen Bewegungs-Bausteine als reine Funktionen (ohne React, ohne Assets).
// Jede Formel ist wortgleich aus code/remotion/src/projects/motion-showvideo/index.tsx herausgeloest, nur die festen
// Projekt-Zeitpunkte sind zu Parametern geworden. Zeit = Frames bei 30 fps (wie im Original), Masse = px bei 1920x1080.
// Die Zeile "Original:" nennt jeweils Symbol und Zeile im kopierten index.tsx.

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const p01 = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
export const eOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const eInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// Gedaempfte Feder 0→1 (Original: replicas/ref-seamless-11/kit.tsx spring). f/start in Frames @30, omega rad/s.
export const spring = (f: number, start: number, omega = 14, zeta = 0.7) => {
  const t = (f - start) / 30;
  if (t <= 0) return 0;
  if (zeta >= 1) return 1 - (1 + omega * t) * Math.exp(-omega * t);
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
};

// ------------------------------------------------------------------ 1. Naht-Kurve: Ease-in in die Naht, Expo-out danach
// EINE Kurve: quadratisch beschleunigen bis zur Naht (schnellster Moment), dort mit DERSELBEN Geschwindigkeit als
// Expo-out weiter. Ableitung stetig: 2·A1/n = (1−A1)/tau  →  A1 = n/(n+2·tau). Kein Ueberschwingen.
// Original: flipP (Z. 384–385, SA/SEAMF/TAU Z. 380–384), S03 Player→Glaskarte, start 118, seam 126, tau 7.
export const seamCurve = (t: number, start: number, seam: number, tau: number) => {
  const n = seam - start, A1 = n / (n + 2 * tau);
  return t <= start ? 0 : t <= seam ? A1 * Math.pow((t - start) / n, 2) : A1 + (1 - A1) * (1 - Math.exp(-(t - seam) / tau));
};

// ------------------------------------------------------------------ 2. Dreh-Nachlauf nach einer Dreh-Transition (L0128)
// Drehung laeuft nach der Naht abklingend weiter (tau 34 f) und wird erst mit der naechsten Bewegung wieder flach.
// Original: flipDrift (Z. 486), seam 126, flat-Fenster 176–204, Amplitude DRIFT_Y 16° / DRIFT_X 4°.
export const spinDrift = (t: number, seam: number, flatFrom: number, flatTo: number, tau = 34) =>
  t <= seam ? 0 : (1 - Math.exp(-(t - seam) / tau)) * (1 - eInOut(p01(t, flatFrom, flatTo)));

// ------------------------------------------------------------------ 3. Kamera-Push mit Restgeschwindigkeit + Kriechen (L0123)
// Hermite-Basis mit Endsteigung: bei t1 noch `resid` (0,6) der Durchschnittsgeschwindigkeit, danach exponentiell
// weiterkriechen (tau 10 f). Wert > 1 nach t1 ist gewollt (Kamera steht nie).
// Original: pushK (Z. 477–480), PUSH0 190, PUSH1 208.
export const pushResidual = (t: number, t0: number, t1: number, resid = 0.6, tau = 10) => {
  if (t <= t1) { const p = p01(t, t0, t1); return (3 * p * p - 2 * p * p * p) + resid * (p * p * p - p * p); }
  return 1 + (resid / (t1 - t0)) * tau * (1 - Math.exp(-(t - t1) / tau));
};

// ------------------------------------------------------------------ 4. bd11-Swipe: exponentiell raus, Schnitt bei Spitze, exponentiell rein (L0125)
// Raus: 13 f beschleunigen (x e^0,2 ≈ 1,22 pro Frame), gesamt −208 px, Spitze ≈ 45 px/f am Schnitt.
// Rein: startet mit 300·0,19 = 57 px/f in dieselbe Richtung und bremst x e^−0,19 ≈ 0,83 pro Frame.
// Alte Ebene zusaetzlich um 1 + 2·|x|/1920 skalieren, damit kein Rand sichtbar wird.
// Original: outX / inX (Z. 1165–1166), benutzt fuer S06→S07 (CUT7 345,7) und S08→S09 (CUT9 440,35).
export const swipeOutX = (t: number, cut: number) => (t <= cut - 13 ? 0 : -16.7 * (Math.exp(0.2 * (Math.min(t, cut) - (cut - 13))) - 1));
export const swipeInX = (t: number, cut: number) => 300 * Math.exp(-0.19 * Math.max(0, t - cut));
export const swipeOutScale = (t: number, cut: number) => 1 + (2 * Math.abs(swipeOutX(t, cut))) / 1920;

// ------------------------------------------------------------------ 5. Wegschiess-Push nach unten (S01→S02, bd1 A→B)
// Ebene faellt beschleunigend weg (gemessene bd1-Tabelle), bleibt voll deckend bis 5 f vor Schluss (L0111).
// Original: S1At dy/fade/df (Z. 222–225). Frames absolut im Projekt (87–97); `tab` = PCHIP aus ref-seamless-11/kit.
export const DROP_DY: [number, number][] = [[87, 0], [88, 12], [89, 28], [90, 57], [91, 99], [92, 153], [93, 225], [94, 316], [95, 441], [96, 616], [97, 860]];
export const dropFade = (t: number, fadeStart = 92, fadeLen = 5) => clamp(1 - (t - fadeStart) / fadeLen);

// ------------------------------------------------------------------ 6. Regler: Ausholen → Strecken → leise Feder (L0120)
// 6 f vor dem Start 10 px gegen die Laufrichtung, +12 % breit / −12 % flach; in der Fahrt mit der Geschwindigkeit
// strecken (bis +22 % breit, −8 % hoch, voll bei 40 px/f); Feder omega 6,5 zeta 0,8 (~1,5 % Ueberschwinger).
// Original: KNOB_V / knobFx (Z. 439–446); start = W3.a 159,6; Weg 0,86 → 0,28 auf 1200 px Spur.
export const knobValue = (t: number, start: number, from = 0.86, to = 0.28, omega = 6.5, zeta = 0.8) =>
  from + (to - from) * spring(t, start, omega, zeta);
export const knobFx = (t: number, start: number, trackPx = 1200) => {
  const v = knobValue(t, start);
  const a = eInOut(p01(t, start - 6, start)) * (1 - eInOut(p01(t, start, start + 3)));
  const vel = Math.abs(knobValue(t + 0.5, start) - knobValue(t - 0.5, start)) * trackPx;   // px/Frame
  const st = clamp(vel / 40);
  return {v, dx: 10 * a, sx: 1 + 0.12 * a + 0.22 * st, sy: 1 - 0.12 * a - 0.08 * st};
};

// ------------------------------------------------------------------ 7. Glas-Linse: eine Fahrt, Vorderkante fuehrt, Hinterkante 1,2 f spaeter (L0122)
// Ausholen 12 px (6 f), dann Feder omega 8 zeta 0,76 (~2,5 % ueber) von x0 nach x1; Breite = Abstand der Kanten + Grundbreite.
// Original: lensAnt / lensC / lensEdges (Z. 707–714): x0 540, x1 1380, Grundbreite 380, Start W4.show+7 = 237.
export const lensAnt = (t: number, t0: number) => eInOut(p01(t, t0 - 6, t0)) * (1 - eInOut(p01(t, t0, t0 + 3)));
export const lensC = (t: number, t0: number, x0: number, x1: number) => x0 - 12 * lensAnt(t, t0) + (x1 - x0) * spring(t, t0, 8, 0.76);
export const lensEdges = (t: number, t0: number, x0: number, x1: number, baseW = 380, trailLag = 1.2) => {
  const ant = lensAnt(t, t0), w = baseW * (1 + 0.12 * ant);
  const lead = lensC(t, t0, x0, x1), trail = lensC(t - trailLag, t0, x0, x1);
  return {l: Math.min(lead, trail) - w / 2, r: Math.max(lead, trail) + w / 2, ant};
};
// Hoehe schrumpft mit der Dehnung: LH = 236·(1 − 0,06·st − 0,12·ant), st = clamp((LW − 380)/(0,3·380))  (S4At Z. 733)

// ------------------------------------------------------------------ 8. Dock-Vergroesserung folgt dem Zeiger (L0131)
// Gauss um die Zeiger-x: w = 188 + 68·amp·exp(−((cx − x)/410)²); amp blendet ueber die Zeigerhoehe ein (300→460 px).
// Original: dockModel (Z. 1949–1966), DW0 188, DWA 68, DSIG 410, Abstand DGAP 25. Breiten iterativ (3x) neu verketten.
export const dockWidths = (centers: number[], cursor: [number, number], w0 = 188, wa = 68, sigma = 410) => {
  const amp = wa * clamp((cursor[1] - 300) / 160);
  return centers.map((cx) => w0 + amp * Math.exp(-Math.pow((cx - cursor[0]) / sigma, 2)));
};
// Dock-Anker nach dem gemessenen bd11-Track (tracks_D.json ic.mes, f383–405): danach weich weiterbremsen
// Original: dAnchor (Z. 1938): 218 − 14·(1 − e^(−(f−405)/7)) − 0,25·(f − 405)
export const dockAnchorAfter = (f: number) => 218 - 14 * (1 - Math.exp(-(f - 405) / 7)) - 0.25 * (f - 405);

// ------------------------------------------------------------------ 9. Kamera faehrt in ein Icon, Ringe brechen auf (L0137)
// Zoom ease-in kubisch (1 → 2,8) ueber 10,5 f bis zum Schnitt, KEIN Federn; Ringe 90 → 5700 px mit p^1,8 ueber 5,5 f.
// Original: S9DockB z (Z. 1989) und RingsLineEm pre-D (Z. 2103). p0 = P0 (Follow-Start).
export const iconDiveZoom = (t: number, p0: number) => 1 + 1.8 * Math.pow(p01(t, p0 - 9, p0 + 1.5), 3);
export const ringsOpenD = (t: number, p0: number) => (t < p0 - 4 ? 0 : lerp(90, 5700, Math.pow(p01(t, p0 - 4, p0 + 1.5), 1.8)));
// Danach ziehen sich die Ringe ums Handy zusammen: EM_D-Tabelle (Z. 2041), Ring-Anteile 1 / 0,782 / 0,588 / 0,405.

// ------------------------------------------------------------------ 10. Handy-Posen glaetten + dezent halten (L0138, L0139)
// Gemessene PnP-Posen [rx, ry, rz, tx, ty, tz] (Rodrigues + Translation, fl 2700 px) ab u0 mit Gauss sigma 4 glaetten,
// ueber 4 f eingeblendet; danach ry ×0,45 (Hochachse) und Elemente nur 55 px aus dem Screen heben.
// Original: PoseK (Z. 1752–1758), U0 138, U1 168; PhoneEm (Z. 2051) v[1]·0,45; z = −55·L (Z. 2082).
export const smoothPoses = (R0: Record<string, number[]>, U0 = 138, U1 = 168, SIG = 4) => {
  const ks = Object.keys(R0).map(Number).sort((a, b) => a - b);
  const P: Record<string, number[]> = {};
  ks.forEach((k) => {
    if (k < U0 || k > U1) { P[String(k)] = R0[String(k)]; return; }
    let w = 0; const acc = R0[String(k)].map(() => 0);
    for (let d = -12; d <= 12; d++) { const kk = Math.min(U1, Math.max(U0 - 3, k + d)); const g = Math.exp(-(d * d) / (2 * SIG * SIG)); w += g; R0[String(kk)].forEach((v, j) => (acc[j] += g * v)); }
    const sm = acc.map((v) => v / w), blend = Math.min(1, (k - U0) / 4);
    P[String(k)] = R0[String(k)].map((v, j) => v + (sm[j] - v) * blend);
  });
  return {P, ks};
};
export const PHONE_YAW_SCALE = 0.45;
export const POP_LIFT_PX = 55;   // bei Handy-Breite 470 px

// UI-Elemente wachsen aus Punkten (gemessene emile-popIn, q = Frames seit Einsatz), 2 f versetzt; Abheben 1,5 f spaeter.
// Original: emPopIn (Z. 2045), EM_POPT av 136,5 / fol 138,5 / msg 140,5 / Tabs 142,5–146,5.
export const POPIN_KEYS: Record<string, number> = {'-2.5': 0.03, '-1.5': 0.06, '-0.5': 0.15, '0.5': 0.32, '1.5': 0.59, '2.5': 0.77, '3.5': 0.88, '4.5': 0.95, '5.5': 0.97, '6.5': 0.99, '7.5': 1};

// ------------------------------------------------------------------ 11. Bewegungsunschaerfe durch Unter-Frames
// n deckende Kopien bei f + (i/(n−1) − 0,5)·shutter, Kopie i mit Deckkraft 1/(i+1) → exakter Mittelwert.
// Original: shutterTs + Avg (Z. 63–66); shutter 0,4 f (0,7 f an der S02→S03-Naht); n je Abschnitt 4–24 (siehe MotionShowvideo).
export const shutterTs = (f: number, n: number, sh = 0.4) => (n <= 1 ? [f] : Array.from({length: n}, (_, i) => f + (i / (n - 1) - 0.5) * sh));

// ------------------------------------------------------------------ 12. Zeit-Warp Bild → Design-Zeit (L0117)
// Abgenommenes Timing bleibt, die VO wird gekuerzt: PCHIP durch [Bild-Frame, Design-Frame] an akustisch gemessenen
// Satzanfaengen, nach dem letzten Punkt 1:1 weiter. Original: warpF (Z. 20) + warp_v4.json.
export const makeWarp = (pts: [number, number][], tab: (f: number, p: [number, number][]) => number) => (f: number) => {
  const [a, b] = pts[pts.length - 1];
  return f >= a ? b + (f - a) : tab(f, pts);
};
