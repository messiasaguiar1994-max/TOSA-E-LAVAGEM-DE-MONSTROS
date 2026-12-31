// Todos os sons são feitos na hora pelo navegador: máquina de tosa, ploc das bolotas, chuveiro, aspirador e a voz do monstro.
let c, saida, musica, ruido, lig = {};
export function liga() {
  if (c) return c.resume(); c = new (window.AudioContext || window.webkitAudioContext)(); const lim = c.createDynamicsCompressor(); lim.connect(c.destination); saida = c.createGain(); saida.gain.value = .9; saida.connect(lim); musica = c.createGain(); musica.gain.value = .1; musica.connect(lim);
  ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const osc = (n, tipo, f, fc) => { const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = tipo; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = fc; g.gain.value = 0; o.connect(fl).connect(g).connect(saida); o.start(); lig[n] = { o, fl, g }; }, chi = (n, tipo, f, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; s.loop = true; s.playbackRate.value = .8 + Math.random() * .4; fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(saida); s.start(); lig[n] = { fl, g }; };
  osc('zum', 'sawtooth', 118, 900); osc('zum2', 'square', 59, 420); chi('corte', 'bandpass', 3400, 1.1); chi('agua', 'bandpass', 3600, .5); chi('bate', 'lowpass', 700, .7); osc('asp', 'sawtooth', 172, 520); chi('puxa', 'bandpass', 1100, 1.3); chi('gorgo', 'lowpass', 380, 6); toca();
}
const vai = (n, v, f, ff) => { const k = c.currentTime, L = lig[n]; L.g.gain.setTargetAtTime(v, k, .05); if (f) L.o.frequency.setTargetAtTime(f, k, .04); if (ff) L.fl.frequency.setTargetAtTime(ff, k, .05); };
// som contínuo da ferramenta. f = força do trabalho agora (0 a 1): a máquina "engasga" quando corta pelo grosso
const MAQ = .4; // volume da máquina de tosa (1 = original)
export function motor(tipo, f = 0, t = 0) {
  if (!c) return; const T = tipo === 'tosa', B = tipo === 'banho', A = tipo === 'sugar', w = .85 + .15 * Math.sin(t * 11) * Math.sin(t * 6.1);
  vai('zum', T ? MAQ * (.075 + f * .03) : 0, 122 - f * 24 + Math.sin(t * 21) * 2 * f, 800 + f * 900); vai('zum2', T ? MAQ * .07 : 0, 61 - f * 12); vai('corte', T ? MAQ * f * .2 * w : 0, 0, 2600 + 1700 * (.5 + .5 * Math.sin(t * 17)));
  vai('agua', B ? .09 * w : 0); vai('bate', B ? (.12 + f * .24) * w : 0, 0, 520 + f * 420); vai('asp', A ? .035 : 0, 172 + f * 40); vai('puxa', A ? .2 + f * .16 : 0, 0, 950 + f * 900 + Math.sin(t * 8) * 160); vai('gorgo', A ? f * .5 * (.5 + .5 * Math.sin(t * 23) * Math.sin(t * 7)) : 0, 0, 260 + 260 * Math.abs(Math.sin(t * 9)));
}
const env = (g, v, a, d, t = c.currentTime) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function sopro(f0, f1, v, dur, tipo = 'lowpass', q = 1, at = 0) { if (!c) return; const s = c.createBufferSource(); s.buffer = ruido; const fl = c.createBiquadFilter(), g = c.createGain(); fl.type = tipo; fl.Q.value = q; const t = c.currentTime + at; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, v, .006, dur, t); s.connect(fl).connect(g).connect(saida); s.start(t, Math.random()); s.stop(t + dur + .1); }
function tom(f0, f1, v, dur, tipo = 'sine', at = 0, dest) { if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = tipo; const t = c.currentTime + at; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, v, .006, dur, t); o.connect(g).connect(dest || saida); o.start(t); o.stop(t + dur + .1); }
const R = (a, b) => a + Math.random() * (b - a);
export const fofo = () => { sopro(R(1800, 3200), 900, .07, .07, 'bandpass', 1.5); };                       // tufo soltando
export const tesoura = () => { for (const a of [0, .09]) { sopro(5200, 7600, .3, .05, 'bandpass', 3, a); tom(3100, 4300, .06, .05, 'triangle', a); } tom(2300, 2100, .05, .16, 'triangle', .1); };
export const aperta = k => { sopro(300 + k * 500, 700 + k * 900, .16 + k * .14, .13, 'bandpass', 5); tom(170 + k * 160, 230 + k * 260, .08, .12, 'triangle'); };   // nhec, nhec
export const ploc = (g = 1) => { const f = R(330, 480); tom(f, f * 3.1, .42 * g, .07); tom(f * 1.4, f * .35, .4 * g, .14, 'sine', .05); sopro(2600, 260, .5 * g, .2, 'lowpass', 2, .02); for (let i = 0; i < 5; i++) sopro(R(500, 1100), 220, .13 * g, .07, 'lowpass', 5, .12 + i * R(.05, .09)); };
export const bolha = () => { const f = R(500, 1400); tom(f, f * 1.9, .06, .06); };
export const estoura = () => { tom(700, 2600, .4, .06); sopro(5200, 700, .5, .22, 'bandpass', .8); tom(160, 60, .5, .24); for (let i = 0; i < 9; i++) { const f = R(700, 1900); tom(f, f * 1.8, .09, .06, 'sine', .08 + i * .045); } };
export const splat = (v = .6) => { sopro(900, 110, v, .3); tom(190, 55, v * .7, .18); for (let i = 0; i < 5; i++) sopro(R(500, 1000), 200, .12, .08, 'lowpass', 3, .12 + i * .07); };
export const assobio = () => tom(1500, 300, .12, .8);
export const boing = () => { tom(120, 420, .3, .2, 'triangle'); tom(420, 180, .2, .18, 'triangle', .18); tom(180, 340, .14, .16, 'triangle', .34); };
export const cresce = () => { for (let i = 0; i < 14; i++) { tom(160 + i * 34, 210 + i * 44, .11, .09, 'triangle', i * .075); sopro(1200 + i * 90, 2400, .05, .08, 'bandpass', 2, i * .075); } };
export const esfrega = () => sopro(R(900, 1500), 600, .22, .2, 'bandpass', 1.3);
export const chupa = () => { const f = R(260, 460); tom(f, f * 2.6, .09, .08); };
export const tremor = () => { for (let i = 0; i < 12; i++) sopro(1500, 500, .3, .07, 'bandpass', 1, i * .085); };
export const sininho = () => [784, 988, 1319].forEach((f, i) => tom(f, f, .13, .5, 'triangle', i * .08));
export const etapa = () => [523, 659, 784, 1047].forEach((f, i) => tom(f, f, .13, .45, 'triangle', i * .09));
export const rolos = () => sopro(300, 1200, .5, 1.6, 'lowpass', .7);
export const fanfarra = () => { [[392, 0], [523, .16], [659, .32], [784, .48], [1047, .72], [1319, .72], [784, .72]].forEach(([f, a]) => { tom(f, f, .12, a > .6 ? 1.8 : .4, 'triangle', a); tom(f / 2, f / 2, .08, a > .6 ? 1.8 : .4, 'sine', a); }); for (let i = 0; i < 14; i++) tom(1500 + i * 130, 1500 + i * 130, .035, .5, 'sine', .8 + i * .06); };
// voz do monstro: um "ã/ô/i" fofinho, sem palavra nenhuma
let grave = 1; export const tomVoz = k => { grave = k; };
function voz(notas, v = .3) { if (!c) return; for (let [f0, f1, at, dur, vog = 'a'] of notas) { f0 *= grave; f1 *= grave; const o = c.createOscillator(), o2 = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), g = c.createGain(), t = c.currentTime + at; o.type = 'sawtooth'; o2.type = 'triangle'; for (const q of [o, o2]) { q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + dur); } vib.frequency.value = 7; vg.gain.value = f0 * .02; vib.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.05, dur * .3)); g.gain.setValueAtTime(v, t + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, t + dur); for (const [f, q, k] of { a: [[850, 5, 1], [1400, 7, .6], [2900, 8, .25]], o: [[480, 5, 1], [900, 7, .5], [2600, 8, .12]], i: [[380, 5, .8], [2300, 9, .7], [3100, 9, .4]], m: [[300, 4, 1], [900, 8, .1]] }[vog]) { const fl = c.createBiquadFilter(), fg = c.createGain(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; fg.gain.value = k; o.connect(fl); o2.connect(fl); fl.connect(fg).connect(g); } g.connect(saida); for (const q of [o, o2, vib]) { q.start(t); q.stop(t + dur + .05); } } }
export const riso = () => { const n = 4 + Math.random() * 3 | 0, b = R(420, 520); voz(Array.from({ length: n }, (_, i) => [b * (1.15 - i * .04), b * .9, i * .13, .1, 'i']), .42); };
export const geme = () => voz([[300, 380, 0, .5, 'm']], .5);
export const alivio = () => voz([[430, 230, 0, .8, 'a']], .34);
export const bocejo = () => voz([[260, 460, 0, .6, 'a'], [460, 210, .55, .8, 'o']], .34);
export const espirro = () => { voz([[320, 480, 0, .3, 'a'], [360, 560, .4, .28, 'a']], .3); sopro(4200, 700, .6, .28, 'bandpass', .8, .8); voz([[620, 260, .78, .24, 'i']], .5); };
export const susto = () => voz([[420, 860, 0, .3, 'o']], .4);
export const rugidinho = () => { voz([[190, 420, 0, .35, 'a'], [420, 560, .3, .55, 'a'], [560, 300, .8, .45, 'a']], .6); sopro(600, 1600, .2, 1.1, 'bandpass', 1); };
export const oba = () => voz([[380, 620, 0, .16, 'o'], [620, 760, .2, .4, 'a']], .45);
export function abaixa(on) { if (c) { musica.gain.setTargetAtTime(on ? .045 : .1, c.currentTime, .2); saida.gain.setTargetAtTime(on ? .55 : .9, c.currentTime, .15); } }
// musiquinha de pet shop: calma, saltitante e bem baixinha
const AC = [[261.6, 329.6, 392, 493.9], [220, 277.2, 329.6, 392], [293.7, 349.2, 440, 523.3], [196, 246.9, 349.2, 392]], ME = [784, 0, 659, 0, 880, 784, 0, 587, 0, 659, 523, 0, 0, 587, 659, 0];
function toca() { let p = 0, prox = c.currentTime + .1; setInterval(() => { while (prox < c.currentTime + .5) { const a = AC[(p >> 3) % 4], at = prox - c.currentTime; if (p % 8 === 0 || p % 8 === 3 || p % 8 === 6) a.forEach((f, i) => tom(f, f, .1, .7, 'triangle', at + i * .012, musica)); if (p % 4 === 0) tom(a[0] / 2, a[0] / 2, .34, .4, 'sine', at, musica); if (p % 4 === 2) tom(2100, 1800, .05, .04, 'square', at, musica); const m = ME[(p * 3 + (p >> 5)) % 16]; if (m) tom(m, m, .09, .4, 'sine', at, musica); p++; prox += p % 2 ? .3 : .22; } }, 120); }
