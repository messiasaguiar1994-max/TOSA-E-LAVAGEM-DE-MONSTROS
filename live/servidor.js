// Lê a live do TikTok (presentes, comentários e tep tep), responde o chat com IA e faz a voz do Chico.
import { randomUUID } from 'crypto';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import * as R from './regras.js';
import { PERSONA, PRONTAS, OI, RECUSAS, LUGA, perguntaDoLuga } from './textos.js';

const E = process.env, CHAVES = [E.OPENAI_API_KEY, E.OPENAI_API_KEY_2, E.OPENAI_API_KEY_3].join(',').split(/[\s,;]+/).filter(Boolean), MODELO = E.OPENAI_MODEL || 'gpt-4o-mini';
const FISH = E.FISH_API_KEY || '', FISH_MODEL = E.FISH_MODEL || 's2.1-pro-free', VOZ = (E.STREAMER_VOICE_ID || '').trim(), EULER = E.EULER_API_KEY || '';
const ENTRE_RESPOSTAS = 9000;  // no máximo uma resposta do chat a cada 9 s (o Chico também precisa jogar)
const TEP = 50;                // a cada 50 tep tep a ferramenta acelera

const semAcento = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), escRe = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nomeRuim = n => R.RE_SEXO.test(n) || R.RE_PROVOCA.test(n) || /^(pinto|pica|rola|xota|corno|penis|xana)$/i.test(semAcento(n));
// nome falado: primeiro nome, só letras; nome feio ou só com emoji vira "meu parceiro"
export function nomeFalado(n) { const p = String(n || '').normalize('NFKC').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/)[0] || ''; return p.length < 2 || p.length > 18 || nomeRuim(p) || nomeRuim(String(n).replace(/[^\p{L}]/gu, '')) ? 'meu parceiro' : p[0].toUpperCase() + p.slice(1).toLowerCase(); }
// nome escrito na tela: o nome do perfil, nunca o @
const nomeTela = n => { n = String(n || '').normalize('NFKC').replace(/[\p{C}\u202a-\u202e]/gu, '').replace(/\s+/g, ' ').trim(); return !n || nomeRuim(n) ? 'Amigo' : [...n].slice(0, 22).join(''); };
function filtra(t, nome) { t = String(t || '').replace(new RegExp('(?<!\\p{L})' + escRe(nome) + '(?!\\p{L})', 'gu'), '⟦⟧'); return R.filtraFala(t).replace(/^["“]|["”]$/g, '').replace(/^\s*chico\s*:\s*/i, '').replace(/\bk{3,}\b/gi, 'hahaha').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim().replace(/⟦⟧/g, nome).slice(0, 220); }

// presente do TikTok -> ferramenta do jogo. Os 8 do cardápio pelo nome; qualquer outro, pelo valor em moedas
const NOMES = [[/^(rose|rosa|red rose|rosa vermelha|white rose|rosa branca)$/, 'rosa'], [/^gg$/, 'gg'], [/^tik ?tok$/, 'tiktok'], [/finger heart|coracao (com|de|no)s? (os )?dedos?|dedo.*coracao/, 'finger'], [/\bdin[oy]\b|dinossaur/, 'dino'], [/doughnut|donut|rosquinha/, 'rosquinha'], [/capybara|capivara/, 'capivara'], [/hat and (mustache|moustache)|chapeu e bigode/, 'chapeu']];
export function qualFerramenta(nome, moedas) {
  const n = semAcento(nome || '').trim(); for (const [re, t] of NOMES) if (re.test(n)) return { tipo: t, vezes: 1 };
  const m = Math.max(1, Math.round(moedas) || 1); if (m >= 99) return { tipo: 'chapeu', vezes: 1 }; if (m >= 30) return { tipo: 'capivara', vezes: Math.floor(m / 30) }; if (m >= 5) return { tipo: 'finger', vezes: Math.floor(m / 5) }; return { tipo: 'rosa', vezes: m };
}

export function montaLive({ app, io }) {
  const LOGS = [], log = (...a) => { const l = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ').slice(0, 300); LOGS.push(new Date().toISOString().slice(11, 19) + ' ' + l); if (LOGS.length > 200) LOGS.shift(); console.log(l); };
  let ultimoErro = '', jogo = {}, telaVoz = null; const pilhas = {}, tira = (k, l) => { if (!pilhas[k]?.length) pilhas[k] = l.map((_, i) => i).sort(() => Math.random() - .5); return l[pilhas[k].pop()]; };
  app.get('/estado', (_q, res) => res.json({ live: liveUser, conectado: !!live && !conectando, ultimoEvento: new Date(ultimoEvento).toISOString(), telas: io.sockets.sockets.size, jogo, ia: CHAVES.length ? 'openai' : 'frases prontas', voz: FISH && VOZ ? 'fish' : 'microsoft', ultimoErro, logs: LOGS.slice(-120) }));

  // ---------- voz (Fish; se falhar, Microsoft grátis; se falhar também, a tela usa a do navegador)
  const audios = new Map(), cache = new Map(); setInterval(() => { const t = Date.now() - 10 * 60e3; for (const [k, v] of audios) if (v.t < t) audios.delete(k); }, 60e3).unref();
  app.get('/audio/:id', (req, res) => { const a = audios.get(req.params.id); if (!a) return res.status(404).end(); res.set('Content-Type', 'audio/mpeg'); res.set('Cache-Control', 'no-store'); res.send(a.buf); });
  let edge = null, pausaFish = 0; const TAG = { feliz: '[happy]', susto: '[surprised]', triste: '[sad]' };
  async function vozFish(t, emo) {
    if (!FISH || !VOZ || Date.now() < pausaFish) return null; const limpo = t.replace(/\.{2,}|…/g, ',').replace(/([!?])[!?]+/g, '$1').replace(/[~*_#"“”[\]]/g, '');
    try { const r = await fetch('https://api.fish.audio/v1/tts', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${FISH}`, 'Content-Type': 'application/json', model: FISH_MODEL }, body: JSON.stringify({ text: (/\b(ha\s*){2,}/i.test(limpo) ? '[laughing] ' : TAG[emo] ? TAG[emo] + ' ' : '') + limpo, reference_id: VOZ, format: 'mp3', mp3_bitrate: 64, latency: 'balanced', normalize: true }) }); if (!r.ok) { if ([401, 402].includes(r.status)) pausaFish = Date.now() + 5 * 60e3; throw new Error('Fish ' + r.status + ' ' + (await r.text()).slice(0, 120)); } const b = Buffer.from(await r.arrayBuffer()); if (b.length < 500) throw new Error('Fish: áudio vazio'); return b; } catch (e) { ultimoErro = e.message; log('Erro na voz:', e.message); return null; }
  }
  async function vozEdge(t) {
    try { if (!edge) { edge = new MsEdgeTTS(); await edge.setMetadata(E.EDGE_VOICE || 'pt-BR-AntonioNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3); } const { audioStream } = edge.toStream(t.replace(/[<>&]/g, ' '), { rate: '+8%', pitch: '+6Hz' }), c = []; await new Promise((ok, nao) => { audioStream.on('data', x => c.push(x)); audioStream.on('close', ok); audioStream.on('end', ok); audioStream.on('error', nao); setTimeout(() => nao(new Error('demorou')), 12000).unref(); }); const b = Buffer.concat(c); if (b.length < 500) throw new Error('áudio vazio'); return b; } catch (e) { log('Erro voz Microsoft:', e.message); try { edge?.close(); } catch { } edge = null; return null; }
  }
  // as falas passam uma de cada vez; as que não têm nome de ninguém ficam guardadas e não gastam de novo
  let vez = Promise.resolve(); function fazVoz(t, emo) { const g = cache.get(t); if (g) return Promise.resolve(g); const p = vez.then(async () => { let b = await vozFish(t, emo), fish = !!b; b ||= await vozEdge(t); if (!b) return null; const id = randomUUID(); if (fish) { cache.set(t, { buf: b }); if (cache.size > 260) cache.delete(cache.keys().next().value); } return { buf: b, id }; }); vez = p.catch(() => { }); return p; }
  const linkVoz = a => { if (!a) return null; const id = randomUUID(); audios.set(id, { buf: a.buf, t: Date.now() }); return '/audio/' + id; };

  // ---------- inteligência
  const pausa = new Map(), recentes = [];
  async function chamaIA(pedido) {
    for (const k of CHAVES) { if ((pausa.get(k) || 0) > Date.now()) continue; try { const body = { model: MODELO, messages: [{ role: 'system', content: PERSONA }, { role: 'user', content: pedido }] }; if (/^gpt-5/.test(MODELO)) body.max_completion_tokens = 300; else { body.max_tokens = 90; body.temperature = .95; } const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000) }); if (!r.ok) { const t = (await r.text()).slice(0, 160); if (r.status === 401 || /insufficient|quota|billing/i.test(t)) pausa.set(k, Date.now() + 10 * 60e3); ultimoErro = 'OpenAI ' + r.status; log('OpenAI', r.status, t); continue; } const t = (await r.json()).choices?.[0]?.message?.content?.trim(); if (t) return t; } catch (e) { log('Erro OpenAI:', e.message); } } return '';
  }
  const ETAPA = { tosa: 'tosando o pelo', espremer: 'espremendo os cravos inflamados dele', banho: 'dando banho', sugar: 'sugando a água suja da mesa' };
  async function responde(it) {
    const n = it.fala, t = it.texto; if (R.RE_CUIDADO.test(t)) return { t: `${n}, agora falando sério: você importa, viu? Procura alguém de confiança ou liga pro CVV, no 188. É de graça, a qualquer hora. Se cuida.` };
    const serio = R.RE_SERIO.test(t), fe = R.RE_FE.test(t), rec = R.RE_POLITICA.test(t) ? 'politica' : R.RE_AMEACA.test(t) ? 'ameaca' : R.RE_PROVOCA.test(t) ? 'provoca' : R.RE_SEXO.test(t) ? 'sexo' : R.RE_SALVE.test(t) && !serio ? 'salve' : R.RE_REPETE.test(t) ? 'repete' : ''; if (rec) return { t: tira('r' + rec, RECUSAS[rec])(n), esconde: !['salve', 'repete'].includes(rec) };
    if (!serio && !fe && perguntaDoLuga(t)) return { t: tira('luga', LUGA)(n) };
    const ia = await chamaIA(`Comentário de ${n}: "${t.replace(/"/g, "'")}"\n(Agora você está ${ETAPA[jogo.etapa] || 'mostrando o monstro'}; ${Number(jogo.pct) || 0}% do serviço feito.${jogo.estado === 'revela' ? ` O bicho acabou de ser revelado: ${jogo.nome}!` : ' O bicho ainda é um mistério.'})${fe ? '\n(Fala de fé: responda com respeito, sem piada.)' : ''}${serio ? '\n(Assunto sério: responda com carinho, sem piada.)' : ''}${recentes.length ? '\nNão comece igual a: ' + recentes.join(' | ') : ''}`);
    if (ia) { const f = filtra(ia, n); recentes.push(f.slice(0, 60)); if (recentes.length > 5) recentes.shift(); return { t: f }; } if (serio) return { t: `${n}, um abraço bem apertado pra você, viu? Tamo junto aqui.` }; const oi = /\b(oi|ol[áa]|opa|eae|e a[ií]|bom dia|boa tarde|boa noite)\b/i.test(t); return { t: tira(oi ? 'oi' : 'pr', oi ? OI : PRONTAS)(n) };
  }
  const fila = [], vistos = new Map(), respondidos = new Map(); let ocupado = false, ultResp = 0;
  function chegouComentario(nome, foto, texto) {
    texto = String(texto || '').replace(/\p{C}/gu, ' ').trim().slice(0, 140); if (texto.length < 2 || !/[a-zà-ú0-9]/i.test(texto) || /https?:|www\./i.test(texto)) return; const k = nome + '|' + texto.toLowerCase(), ag = Date.now(); if (ag - (vistos.get(k) || 0) < 120e3) return; vistos.set(k, ag); if (vistos.size > 500) vistos.clear();
    const cuidado = R.RE_CUIDADO.test(texto); if (!cuidado && (ag - (respondidos.get(nome) || 0) < 15000 || fila.some(i => i.nome === nome))) return; const it = { nome, foto, texto, fala: nomeFalado(nome), t: ag, cuidado }; if (cuidado) fila.unshift(it); else { fila.push(it); while (fila.length > 5) { const j = fila.findIndex(x => !x.cuidado); if (j < 0) break; fila.splice(j, 1); } }
  }
  setInterval(async () => {
    if (ocupado || !fila.length || !telaVoz || Date.now() - ultResp < ENTRE_RESPOSTAS) return; const it = fila.shift(); if (!it.cuidado && Date.now() - it.t > 45e3) return; ocupado = true;
    try { const r = await responde(it), a = linkVoz(await fazVoz(r.t, 'curioso')); respondidos.set(it.nome, Date.now()); if (respondidos.size > 500) respondidos.clear(); io.emit('comentario', { nome: nomeTela(it.nome), foto: it.foto, texto: r.esconde ? '' : it.texto, resposta: r.t, audio: a }); log('Chat:', it.nome, '→', it.texto, '| Chico:', r.t); } catch (e) { log('Erro na resposta:', e.message); } ultResp = Date.now(); ocupado = false;
  }, 500).unref();

  // ---------- presentes e tep tep
  function chegouPresente(nome, foto, gift, moedas, qtd) { const f = qualFerramenta(gift, moedas), n = Math.min(500, Math.max(1, qtd) * f.vezes); log('Presente:', nome, '→', qtd, 'x', gift || '?', `(${moedas})`, '→', f.tipo, n); io.emit('presente', { tipo: f.tipo, nome: nomeTela(nome), fala: nomeFalado(nome), foto, qtd: n }); }
  let teps = 0, ultTep = 0; function chegouTep(n) { teps += Math.max(1, Math.min(200, Number(n) || 1)); if (teps >= TEP && Date.now() - ultTep > 5000) { teps = 0; ultTep = Date.now(); io.emit('teptep'); } }

  // ---------- live do TikTok
  const pf = u => { const f = u?.profilePicture?.url?.[0] || u?.profilePicture?.urls?.[0] || u?.avatarThumb?.urlList?.[0] || u?.avatarThumb?.url?.[0] || u?.avatarMedium?.urlList?.[0] || u?.avatarLarge?.urlList?.[0] || u?.profilePictureUrl || ''; return f ? '/foto?u=' + encodeURIComponent(f) : ''; };
  const nomeDe = d => d.user?.nickname || d.user?.displayId || d.user?.uniqueId || d.nickname || d.uniqueId || '';
  const jaVi = new Map(); function repetido(d, tipo) { const u = d.user?.userId || d.user?.uniqueId || '', ids = []; if (d.common?.msgId && String(d.common.msgId) !== '0') ids.push(tipo + d.common.msgId); if (tipo === 'gift' && d.groupId && String(d.groupId) !== '0') ids.push(['g', u, d.giftId, d.groupId, d.repeatCount || 1].join(':')); const ag = Date.now(), r = ids.some(i => jaVi.has(i)); for (const i of ids) jaVi.set(i, ag); if (jaVi.size > 2000) for (const [k, t] of jaVi) if (ag - t > 120e3) jaVi.delete(k); return r; }
  let live = null, liveUser = '', ultimoEvento = Date.now(), reconT = null, tentaT = null, conectando = '', gen = 0, pacoteAte = Infinity, semSinal = true, semInfo = false;
  const velho = d => { if (Date.now() < pacoteAte) return true; let c = Number(d?.common?.createTime || d?.createTime || 0); if (c && c < 1e12) c *= 1000; return !!c && Date.now() - c > 60e3; };
  function reconecta(motivo, ms = 15000) { if (reconT || !liveUser) return; const u = liveUser; log('Reconectando (' + motivo + ')'); io.emit('status', { texto: 'Procurando a live de novo…' }); reconT = setTimeout(() => { reconT = null; gen++; conectando = ''; try { live?.disconnect(); } catch { } live = null; liveUser = ''; ultimoEvento = Date.now(); conecta(u); }, ms); }
  setInterval(() => { if (!live || !liveUser || conectando || reconT || !io.sockets.sockets.size) return; const p = Date.now() - ultimoEvento; if (semSinal && p > 60e3) reconecta('sem sinal desde que conectou', 1000); else if (p > 180e3) reconecta('3 min sem sinal', 1000); }, 15000).unref();
  async function conecta(usuario) {
    if (!usuario || conectando === usuario || (live && liveUser === usuario && Date.now() - ultimoEvento < 90e3)) return; clearTimeout(tentaT); const g = ++gen; try { live?.disconnect(); } catch { } liveUser = conectando = usuario; const op = { processInitialData: false, fetchRoomInfoOnConnect: !semInfo }; if (EULER) op.signApiKey = EULER; const esta = live = new TikTokLiveConnection(usuario, op), valores = new Map();
    live.on(WebcastEvent.CHAT, d => { if (live !== esta || velho(d) || repetido(d, 'chat')) return; chegouComentario(nomeDe(d), pf(d.user), d.content ?? d.comment); });
    live.on(WebcastEvent.GIFT, d => { if (live !== esta || velho(d)) return; const tp = d.giftType ?? d.giftDetails?.giftType ?? d.gift?.type; if (tp === 1 && !d.repeatEnd) return; if (repetido(d, 'gift')) return; const v = valores.get(String(d.giftId)) || {}; chegouPresente(nomeDe(d), pf(d.user), d.giftDetails?.giftName || d.gift?.name || d.giftName || v.nome || '', Number(d.gift?.diamondCount || d.giftDetails?.diamondCount || d.extendedGiftInfo?.diamond_count || v.moedas || 0) || 1, Number(d.repeatCount || d.comboCount || 1)); });
    live.on(WebcastEvent.LIKE, d => { if (live === esta && Date.now() > pacoteAte) chegouTep(d.likeCount ?? d.count); });
    const sinal = () => { if (Date.now() < pacoteAte) return; ultimoEvento = Date.now(); semSinal = false; }; for (const e of [WebcastEvent.CHAT, WebcastEvent.GIFT, WebcastEvent.MEMBER, WebcastEvent.LIKE, WebcastEvent.ROOM_USER, WebcastEvent.FOLLOW, WebcastEvent.SOCIAL]) if (e) live.on(e, sinal);
    live.on(WebcastEvent.STREAM_END, () => { if (live === esta) reconecta('a live terminou', 20000); }); live.on(ControlEvent.DISCONNECTED, () => { if (live === esta) reconecta('a conexão caiu', 20000); }); live.on(ControlEvent.ERROR, e => log('Aviso do TikTok:', e?.info || e?.message || 'erro')); pacoteAte = Infinity;
    try { await Promise.race([live.connect(), new Promise((_, nao) => setTimeout(() => nao(new Error('demorou demais para conectar')), 40000).unref())]); if (g !== gen) { try { esta.disconnect(); } catch { } return; } conectando = ''; pacoteAte = Date.now() + 4000; semSinal = true; ultimoEvento = Date.now(); log('Conectado na live de', usuario); io.emit('status', { texto: `Conectado na live de @${usuario}`, ok: true }); esta.fetchAvailableGifts?.().then(l => { for (const x of Array.isArray(l) ? l : l?.gifts || []) if (x?.id) valores.set(String(x.id), { nome: x.name || '', moedas: Number(x.diamond_count ?? x.diamondCount ?? 0) }); log('Lista de presentes:', String(valores.size)); }).catch(() => { }); }
    catch (e) { try { esta.disconnect(); } catch { } if (g !== gen) return; conectando = ''; if (!semInfo && /room ?info/i.test(e.message)) semInfo = true; ultimoErro = e.message; log('Erro ao conectar:', e.message); io.emit('status', { texto: `Não consegui conectar em @${usuario}. A live está aberta? Tento de novo em 30 s.` }); live = null; liveUser = ''; tentaT = setTimeout(() => { if ([...io.sockets.sockets.values()].some(x => x.data.live)) conecta(usuario); }, 30000); }
  }

  // ---------- telas: só UMA fala em voz alta (a da live); as outras ficam mudas, para não dar eco
  const define = id => { telaVoz = id; for (const [k, s] of io.sockets.sockets) s.emit('papel', { voz: k === id }); };
  io.on('connection', s => {
    s.on('disconnect', () => { if (telaVoz !== s.id) return; const o = [...io.sockets.sockets.values()].filter(x => x.id !== s.id && x.data.on); define((o.find(x => x.data.live) || o[0])?.id || null); });
    s.on('iniciar', q => { const u = String(q?.usuario || '').replace(/^@/, '').trim(); s.data.on = true; s.data.live = /^[\w.]{2,30}$/.test(u); const a = telaVoz && io.sockets.sockets.get(telaVoz); if (s.data.live || !a || !a.data.live) define(s.id); else s.emit('papel', { voz: false }); if (s.data.live) conecta(u); });
    s.on('jogo', q => { if (s.id === telaVoz && q) jogo = { estado: String(q.estado).slice(0, 12), etapa: String(q.etapa).slice(0, 12), pct: Number(q.pct) || 0, nome: String(q.nome || '').slice(0, 30) }; });
    let usos = []; s.on('voz', async (q, ack) => { if (typeof ack !== 'function') return; const t = String(q?.t || '').slice(0, 230), ag = Date.now(); usos = usos.filter(x => ag - x < 60e3); if (s.id !== telaVoz || t.length < 2 || (!cache.has(t) && usos.length >= 24)) return ack(null); if (!cache.has(t)) usos.push(ag); try { ack(linkVoz(await fazVoz(t, q.emo))); } catch { ack(null); } });
  });
  return { chegouComentario, chegouPresente, chegouTep };
}
