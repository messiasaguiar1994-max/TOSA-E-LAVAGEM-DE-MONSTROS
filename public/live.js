// Liga o jogo no servidor da live. Fora do servidor (na prévia), não faz nada e o jogo segue só com os botões.
// Link da live: /?user=SEU_ARROBA&auto=1   (já abre jogando no piloto automático, sem painel)
import './jogo.js';
const qs = new URLSearchParams(location.search), user = (qs.get('user') || '').replace(/^@/, ''), J = window.jogo; let sock = null, dono = true;
const aviso = (t, ok) => { let d = document.getElementById('aviso'); if (!d) { d = document.createElement('div'); d.id = 'aviso'; document.body.append(d); } d.textContent = t; d.className = ok ? 'ok' : ''; clearTimeout(d.t); d.t = setTimeout(() => { d.className = 'fim'; }, ok ? 4000 : 8000); };
function liga() {
  if (!sock) return; sock.emit('iniciar', { usuario: user });
}
const s = document.createElement('script'); s.src = '/socket.io/socket.io.js'; s.onload = () => {
  if (!window.io) return; sock = window.io(); let on = false; J.aoComecar(() => { on = true; liga(); });
  sock.on('connect', () => { if (on) liga(); }); sock.on('disconnect', () => { if (on) aviso('Servidor fora do ar, tentando de novo…'); });
  sock.on('status', q => { if (user) aviso(q.texto, q.ok); }); sock.on('papel', q => { dono = !!q.voz; J.mudo(!dono); if (!dono) aviso('Tela sem voz: outra tela já está falando', true); });
  if (user) { sock.on('presente', J.presente); sock.on('teptep', J.teptep); sock.on('comentario', q => J.comentario(q.nome, q.texto, q.resposta, q.foto, q.audio)); }
  J.voz((t, emo) => new Promise(ok => { if (!sock.connected || !dono) return ok(null); const x = setTimeout(() => ok(null), 14000); sock.emit('voz', { t, emo }, a => { clearTimeout(x); ok(a); }); }));
  setInterval(() => { if (!on || !dono) return; const i = J.info(); sock.emit('jogo', { estado: i.estado, etapa: i.etapa, pct: Math.round((1 - i.sobra / i.total) * 100), nome: i.estado === 'revela' ? J.b.C.nome : '' }); }, 4000);
}; document.head.append(s);
if (qs.get('auto') === '1') J.comeca();
