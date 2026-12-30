// Tosa e Lavagem de Monstros: serve o jogo (pasta public) e liga ele na live do TikTok (live/servidor.js).
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { criarPages } from './github-pages.js';
import { montaLive } from './live/servidor.js';

const PORT = process.env.PORT || 3000, E = process.env, app = express();
app.get('/saude', (_q, res) => res.json({ ok: true, ia: !!E.OPENAI_API_KEY, fish: !!E.FISH_API_KEY, vozChico: !!E.STREAMER_VOICE_ID, euler: !!E.EULER_API_KEY }));
// com o GitHub Pages do repositório ligado, os arquivos pesados saem por lá (não gastam a franquia da Render)
const pages = criarPages('public', new URL('./public', import.meta.url).pathname, 'img/g_rosa.webp', /^(dados\/|lib\/three\.core\.js)/);
app.use((req, res, next) => { let rel = ''; try { rel = decodeURIComponent(req.path); } catch { } if ((req.method === 'GET' || req.method === 'HEAD') && pages.redirecionar(res, rel)) return; next(); });
app.use(express.static('public', { maxAge: '1h', setHeaders: (res, arq) => { if (/\.(html|js)$/.test(arq)) res.setHeader('Cache-Control', 'no-cache'); } }));
// fotos de perfil do TikTok
const fotos = new Map();
app.get('/foto', async (req, res) => {
  const u = String(req.query.u || ''); let host = ''; try { host = new URL(u).hostname; } catch { }
  if (!/^https:/.test(u) || !/(^|\.)(tiktokcdn(-[a-z]+)?|byteimg|ibyteimg|muscdn)\.com$/.test(host)) return res.status(400).end();
  try {
    let f = fotos.get(u);
    if (!f) { const r = await fetch(u, { signal: AbortSignal.timeout(10000) }); if (!r.ok) return res.status(404).end(); f = { tipo: r.headers.get('content-type') || 'image/jpeg', buf: Buffer.from(await r.arrayBuffer()) }; if (!/^image\//.test(f.tipo) || f.buf.length > 2e6) return res.status(413).end(); fotos.set(u, f); if (fotos.size > 300) fotos.delete(fotos.keys().next().value); }
    res.set('Content-Type', f.tipo); res.set('Cache-Control', 'public, max-age=86400'); res.send(f.buf);
  } catch { res.status(502).end(); }
});
const http = createServer(app), io = new Server(http);
montaLive({ app, io });
http.listen(PORT, () => console.log('Tosa e Lavagem de Monstros no ar na porta', PORT));
