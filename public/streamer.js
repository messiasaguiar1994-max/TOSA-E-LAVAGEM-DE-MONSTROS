// Chico na bolinha: duas fotos (olho aberto e fechado). Respira, olha para os lados, pisca, reage e mexe com a voz.
const trocaFoto = (c, n) => { c.style.backgroundImage = `url(img/streamer_${n}.webp)`; };
for (const n of ['aberto', 'fechado']) new Image().src = `img/streamer_${n}.webp`;

export function criaStreamer({ ativo = true, leve = false, ultra = false } = {}) {
  const el = document.getElementById('streamer'), nome = document.getElementById('st-nome');
  if (!el || !ativo) return { anima() {}, reage() {}, fala() {}, ativo: false };
  el.style.display = 'block'; if (nome) nome.style.display = 'flex';
  const corpo = el.querySelector('#st-corpo'), cab = el.querySelector('#st-cabeca'), boca = el.querySelector('#st-boca');
  const palco = el.querySelector('#st-palco') || corpo;
  for (const c of [corpo, cab, boca]) trocaFoto(c, 'aberto');
  const pisca = { prox: 2 + Math.random() * 3, ate: 0, dupla: false, fechado: false };
  const gesto = { prox: 3, tipo: null, t: 0, dur: 2, dir: 1 };
  let ult = 0, falando = false, nivel = 0, queixo = 0, jogo = 0;

  function fala(on) { falando = !!on; }
  // reações com o corpo (só com as duas fotos, sem careta): feliz pula, triste baixa a cabeça, susto recua, curioso chega perto
  const re = { tipo: '', t: 0, dur: 1 }, DUR = { feliz: 2, triste: 3.2, susto: 1.5, curioso: 2.8 };
  function reage(tipo) { if (DUR[tipo]) { re.tipo = tipo; re.t = 0; re.dur = DUR[tipo]; } }
  let hum = 0;

  let ultCss = 0;
  if (leve) el.classList.add('leve');
  function anima(t, { dx = 0, dz = 0, jogando = false, nivelVoz = 0, humor = 0, tensao = 0 } = {}) {
    if (leve && t - ultCss < 1 / (ultra ? 10 : 15)) return; // modo leve: a bolinha mexe 15 vezes por segundo (gasta bem menos)
    ultCss = t;
    const dt = Math.min(.1, t - (ult || t)); ult = t;
    jogo += ((jogando ? 1 : 0) - jogo) * Math.min(1, dt * 3);
    // voz: sobe e desce devagar (boca humana, nada de boneco de ventríloquo)
    const alvo = falando ? (nivelVoz > 0 ? Math.min(1, Math.max(.15, nivelVoz)) : .55) : 0;
    nivel += (alvo - nivel) * Math.min(1, dt * 6);
    const silaba = falando ? (Math.sin(t * 7.3) * .5 + .5) * (Math.sin(t * 2.9) * .3 + .7) : 0; // ritmo de fala por baixo da máscara
    queixo += ((falando ? nivel * (.45 + .55 * silaba) : 0) - queixo) * Math.min(1, dt * 7);

    // gestos de gente parada na frente da câmera (os mesmos do Chico)
    gesto.prox -= dt;
    if (gesto.prox <= 0 && !gesto.tipo) {
      const tipos = ['olha', 'olha', 'inclina', 'acena', 'ajeita'];
      gesto.tipo = tipos[Math.floor(Math.random() * tipos.length)]; gesto.t = 0;
      gesto.dir = Math.random() < .5 ? -1 : 1; gesto.dur = 1.8 + Math.random() * 1.8; gesto.prox = 4 + Math.random() * 5;
    }
    let gx = 0, gy = 0, gr = 0, cr = 0;
    if (gesto.tipo) {
      gesto.t += dt; const k = Math.min(1, gesto.t / gesto.dur), env = Math.sin(Math.PI * k);
      if (gesto.tipo === 'olha') { gx = gesto.dir * 1.2 * env; gr = gesto.dir * 1.0 * env; }
      else if (gesto.tipo === 'inclina') gr = gesto.dir * 2.4 * env;
      else if (gesto.tipo === 'acena') gy = Math.max(0, Math.sin(k * Math.PI * 4)) * .9 * (1 - k);
      else if (gesto.tipo === 'ajeita') { cr = gesto.dir * .7 * env; gy = -.5 * env; }
      if (k >= 1) gesto.tipo = null;
    }
    // jogando com o Julius (W/A/S/D): a cabeça acompanha de leve o lado que ele anda
    gx += dx * 1.2 * jogo; gr += dx * 1.6 * jogo; gy += (.5 + dz * .4) * jogo;
    hum += (humor - hum) * Math.min(1, dt * 2); let zoom = tensao * .05 + Math.max(0, hum) * .015, corpoY = 0, dorme = false;
    gy += Math.max(0, -hum) * 2.6; gx += Math.sin(t * 9) * tensao * .25; // emburrado olha pra baixo; na reta final fica inquieto e chega mais perto
    if (re.tipo) { re.t += dt; const k = Math.min(1, re.t / re.dur), env = Math.sin(Math.PI * Math.min(1, k * 1.15)) || 0;
      if (re.tipo === 'feliz') { const p = Math.abs(Math.sin(k * Math.PI * 4)) * (1 - k * .6); corpoY = -p * 5; gr += Math.sin(k * Math.PI * 4) * 4 * (1 - k); }
      else if (re.tipo === 'triste') { gy += env * 4.5; gr += Math.sin(k * Math.PI * 5) * 4 * env; dorme = k > .08 && k < .38; corpoY = env * 2.5; }
      else if (re.tipo === 'susto') { const q = Math.exp(-k * 4); zoom -= q * .09 * Math.min(1, k * 14); gx += Math.sin(re.t * 38) * q * 1.6; corpoY = -q * 3; }
      else if (re.tipo === 'curioso') { zoom += env * .1; gr += env * 5; gy += env * 1.4; }
      if (k >= 1) re.tipo = ''; }
    const quieto = Math.sin(t * .4) * .6 + Math.sin(t * 1.05) * .25;
    const fl = falando ? Math.sin(t * 2.2) * .8 * Math.min(1, nivel + .2) : 0, acenoFala = falando ? Math.sin(t * 2.9) * .35 * nivel : 0;
    // respiração lenta (~5 s por respiração) + leve balanço do corpo na cadeira
    const resp = (Math.sin(t * 1.25) + 1) / 2, balanco = Math.sin(t * .33) * .4 + cr;
    palco.style.transform = `translateY(${corpoY.toFixed(2)}%) scale(${(1.1 + zoom).toFixed(4)})`;
    corpo.style.transform = `rotate(${balanco.toFixed(2)}deg) scale(${(1 + resp * .008).toFixed(4)}, ${(1 + resp * .02).toFixed(4)})`;
    cab.style.transform = `translate(${(gx + Math.sin(t * .29) * .45 + balanco * .9).toFixed(2)}%, ${(-resp * 1.2 + gy + acenoFala).toFixed(2)}%) rotate(${(quieto + fl + gr + balanco * .6).toFixed(2)}deg)`;
    // boca: o queixo desce um tiquinho e a máscara estica junto (dentro da cabeça, então acompanha ela)
    boca.style.transform = `translateY(${(queixo * 2.3).toFixed(2)}%) scaleY(${(1 + queixo * .04).toFixed(4)})`;
    // piscar (às vezes duas vezes seguidas)
    if (t > pisca.prox) { pisca.ate = t + .14; pisca.prox = pisca.dupla ? t + .3 : t + 2.5 + Math.random() * 4; pisca.dupla = !pisca.dupla && Math.random() < .2; }
    const fecha = dorme || t < pisca.ate;
    if (fecha !== pisca.fechado) { pisca.fechado = fecha; trocaFoto(cab, fecha ? 'fechado' : 'aberto'); }
  }
  return { anima, reage, fala, ativo: true };
}
