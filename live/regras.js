// Regras de segurança das falas (as mesmas do jogo do Luga)
export const RE_CUIDADO = /(sem comer|n[aã]o (t[oô]|estou|to) comendo|passando fome|dias? sem comida|me matar|suic[ií]d|me cortar|me machucar|tirar (a )?minha (pr[oó]pria )?vida|quero morrer|n[aã]o quero (mais )?viver)/i;
export const RE_FE = /\b(deus|jesus|cristo|nossa senhora|virgem maria|esp[ií]rito santo|am[eé]m|ora[çc][aã]o|orar|rezar|reza|igreja|b[ií]blia|b[eê]n[çc][aã]o|aben[çc]o|gl[oó]ria a deus|aleluia)\b/i;
export const RE_SERIO = /(c[aâ]ncer|tumor|leucemia|quimio|hospital|internad|\buti\b|cirurgia|doen[çc]a|doente|enferm|morreu|mort[aoe]s?\b|faleceu|falecid|velório|velorio|enterro|luto|perdi (meu|minha)|acidente|depress|ansiedade|autis|deficien|diagn[oó]stic|tratamento|venci o|curad[oa]|sobrevivi|terminou comigo|me largou|me deixou|me trocou|me traiu|separ[ae]|div[oó]rcio|sozinh[oa]|triste|chorando|desempregad|demitid|perdi o emprego)/i;
export const RE_POLITICA = /\b(lula|bolsonaro|bolsonarista|petista|\bpt\b|psdb|elei[çc][aã]o|eleitor|votar|voto|presidente|deputad[oa]|senador|vereador|prefeit[oa]|governador|partido|direita|esquerda|comunista|ditadura|stf|moraes|trump)\b/i;
export const RE_AMEACA = /\b(tacar|jogar|atirar) (uma )?(pedra|tijolo|bomba)|\b(te |vou te |vou )?(matar|esfaquear|furar|bater em|quebrar sua|quebrar tua|dar um tiro|meter bala)|\b(arma|rev[oó]lver|pistola|faca|facada|tiro)\b/i;
export const RE_REPETE = /\b\d+\s*x?\s*vezes\b|\b(diz|diga|dizer|repete|repita|repetir|pronuncia|pronuncie|soletra|soletre|grita|grite|canta|cante)\b|\b(fala|fale|falar)\s*["“'«:]|\b(fala|fale)\s+(?!(s[eé]rio|comigo|v[oô]|vov[oô]|v[eé]i|v[eé]io|velho|luga|seu|a[ií]|ae|mano|meu|minha|mais|baixo|alto|logo|qual|quantos?|quantas?|como|pra|de|do|da|sobre|com|tu|vc|voc[eê]|oi|ol[aá]|bom|boa|tchau|isso|nada|n[aã]o|sim|ent[aã]o|uma|um)(?=[\s!?.,]|$))\S+/i;
export const RE_SEXO = /\b(cag[aueo]\w*|cagad\w*|merda|coc[oô]|mij[aeo]\w*|mij[aã]o|peid\w*|vomit\w*|vômit\w*|catarro|meleca|descarga|sexo|transa|transar|gozar|gozo|pau|rola|piroca|buceta|xereca|peit[aã]o|peitos?|bunda|bundinha|senta(r)? no|sento no|no grosso|lingui[çc]a|mamar|chupa|chupar|pelad[oa]|nudes?|tes[aã]o|excitad[oa]|putaria|picadura|atr[aá]s ou na frente|caralho|porra|krai|carai|cacete|fod[ae]|merda|cu)\b/i;
export const RE_PROVOCA = /\b(hitler|nazi\w*|nazismo|holocausto|su[aá]stica|estupr\w*|pedofil\w*|terroris\w*|bin laden|isis|gay|sougay|so gay|viad[oa]|baiola|boiola|bicha|sapat[aã]o|traveco|neck\s*hurt|nig+[aeh]*|neg[aã]o|macaco|macaca|vagabund[oa]|put[oa])\b/i;
export const RE_SALVE = /\b(salve|manda (um )?(oi|beijo|abra[çc]o)|fala (um )?oi|diz (um )?oi)\b.*\b(pr[ao]|pro|para|pros?|pras?)\b/i;
export const FALA_DO_M = /(chico|streamer|esse a[ií] de cima|ele a[ií] de cima|o de cima|da bolinha|de m[aá]scara|de bon[eé]|esse a[ií] em cima|esse a[ií] do canto)/i;
export function filtraFala(t) {
  if (!t) return t;
  return t
    .replace(/\b(porra|caralho|merda|bosta|puta|puto|fod[ae]r?|fodido|cacete|desgraçad[oa]|viad[oa]|cuz[aã]o|arrombad[oa]|piroca|buceta|cu)\b/gi, (m) => m[0] === m[0].toUpperCase() ? 'Caramba' : 'caramba')
    // rede de segurança: nada de xingar quem comenta (a IA às vezes escapa)
    .replace(/\bcego em tiroteio\b/gi, 'cachorro em dia de mudança')
    .replace(/\b(hitler|nazista|nazismo|nazi)\b/gi, 'aquele lá')
    .replace(/\b(atrasad[oa]s?|mongol[oa]?|d[eé]bil|demente|aleijad[oa]s?)\b/gi, (m) => m[0] === m[0].toUpperCase() ? 'Danado' : 'danado')
    .replace(/\b(burr[oa]s?|idiotas?|imbecis|imbecil|ot[aá]ri[oa]s?|babacas?|trouxas?|lerd[oa]s?|retardad[oa]s?|safad[oa]s?|desgramad[oa]s?|vagabund[oa]s?|nojent[oa]s?|feios[oa]s?|bocó)\b/gi, (m) => m[0] === m[0].toUpperCase() ? 'Danado' : 'danado')
    .replace(/\bcal[ae] (a )?boca\b/gi, (m) => m[0] === 'C' ? 'Fala baixo' : 'fala baixo')
    .replace(/\bpintos?\b/gi, (m) => m.toLowerCase() === 'pintos' ? 'pintinhos' : 'pintinho')
    .replace(/\b([Pp]el[ao]s?|[Dd][ao]s?|[Nn][ao]s?|[Ee]ss[ae]s?|[Ee]st[ae]s?|[Uu]ma?|[Ss]ua|[Ss]eu|[Aa]|[Oo])\s+(rosas?|roses?|capivaras?|capybaras?|trevos?|caracol|caracóis|dinos?)\b/gi, () => 'o carinho')
    .replace(/\b(rosas?|roses?|finger heart|heart me|tiny din[oy]|mini dino|capybara|capivaras?|shamrock|galaxy|universe|tiktok gift)\b/gi, 'carinho')
    .replace(/\bpresentes\b/gi, (m) => m[0] === 'P' ? 'Agrados' : 'agrados').replace(/\bpresente\b/gi, (m) => m[0] === 'P' ? 'Agrado' : 'agrado')
    .replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
}
