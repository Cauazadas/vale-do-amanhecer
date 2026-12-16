/* Nome no Vale é só letra (pedidos de Cauã, 2026-12-16): sem
   nome vulgar, sem número e sem caractere especial. Personagem
   novo e usuário de conta nova fora da regra são recusados na
   criação, e nome antigo fora da regra aparece como "Herói"
   para os outros no online (presença, chat, amigos e
   casamento) sem apagar nem renomear o save de ninguém, e
   conta antiga com número/símbolo no usuário continua
   entrando normal (a regra vale para conta nova). Acento é
   letra e vale (Cauã); no nome do herói, espaço entre
   palavras também vale (Cauã GM). O filtro mora aqui e é
   compartilhado: o cliente importa daqui (igual ao
   marriage-pool) para recusar na tela, e o servidor usa o
   mesmo para recusar/mascarar de verdade, mesmo se alguém
   mandar direto pela ação.

   A comparação ignora acento, maiúscula, letra repetida e
   troca comum de letra por número/símbolo (put4, c4ralho,
   $afada), e também nome espaçado ou pontuado (p.u.t.a,
   p u t a). Palavra inocente que só contém um pedaço parecido
   no meio não é barrada: Computador, Paulo, Rolando, Cunha,
   Enviado, Abundância, Boston, Porrada, Fodástico, Chupeta,
   Pica-Pau e Mamaco passam normal. */

const LEET: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a",
  "5": "s", "7": "t", "8": "b", "@": "a", "$": "s",
};

function normalizar(nome: string, leet: boolean): string {
  const base = nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  /* com leet, put4 vira puta; sem leet, número vira separador
     e pau123 continua pau (número no fim não esconde o nome) */
  return (leet
    ? base.replace(/[0134578@$]/g, (c) => LEET[c] ?? c)
    : base
  ).replace(/ph/g, "f");
}

function colapsar(s: string): string {
  return s.replace(/(.)\1+/g, "$1");
}

/* nomes inocentes que esbarrariam numa regra de final de nome */
const LIBERADOS = new Set(["picapau", "disputa", "computa"]);

/* pedaços que são vulgares em qualquer posição do nome */
const PEDACOS = [
  "caralh", "kralh", "bucet", "xoxot", "xerec", "arrombad",
  "vagabund", "prostitut", "boquete", "punheta", "masturb",
  "orgasm", "ejacul", "clitoris", "penis", "vagina", "testicul",
  "desgrac", "merd", "safad", "tarad",
  "fuck", "bitch", "pussy", "asshole", "whore", "blowjob",
  "dildo", "bastard", "onlyfans", "xvideos", "pornhub",
];

/* palavras curtas que só barram sozinhas (senão Paulo, Rolando
   e Cunha cairiam junto) */
const PALAVRAS = new Set([
  "cu", "pau", "rola", "pica", "xana", "verga", "anus", "gozo",
  "fdp", "pqp", "vsf", "vtnc", "tmnc", "tnc", "krl",
]);

/* começo de palavra vulgar, com as terminações comuns
   (diminutivo, aumentativo, plural) */
const COMECOS: RegExp[] = [
  /^put(a|o|aria|inha|ao|ona|inho|oes)/,
  /^fod(?!astic)(a|inha|ao|ona|er|endo|ido|ida|eu)/,
  /^porr(a(?!da)|inha|ao|ona)/,
  /^bost(a|inha|ao|ona)/,
  /^piro(c|q)/,
  /^cuz(ao|inho|uda|udo|ona|oes)/,
  /^pauz(udo|uda|ao|inho)/,
  /^pauduro/,
  /^rol(inha|ao|uda|udo|oes)/,
  /^bund(a|inha|ao|uda|udo|ona|oes)/,
  /^tet(a|as|inha|inhas|uda|udas|ao|oes)$/,
  /^peit(uda|udo|ao|ona|oes)/,
  /^vadia/,
  /^corn(o|a|ao|ona|udo|uda|oes)/,
  /^viad(o|ao|ona|oes)/,
  /^bicha(s|ao|ona|oes)?$/,
  /^baitola/, /^boiola/, /^sapatao/, /^traveco/,
  /^goz(ar|ando|ou|ada|ado)/,
  /^chupa(r|ndo|da|do)?$/,
  /^mamada/,
  /^sex(o|ual|y)/,
  /^porno/,
  /^cag(ao|ada|ado|ar|ando|ou|oes)/,
  /^mij(a|ao|ar|ando|ou|oes)/,
  /^peid(o|ao|ar|ando|oes)/,
  /^tesao/, /^tesud/,
  /^pelad(a|o|ao|ona|oes)/,
  /^nude(s)?$/,
  /^eret(o|a)/, /^erecao/,
  /^hentai/,
  /^rapariga/, /^quenga/, /^piriguete/, /^babaca/,
  /^cachorra(s)?$/,
  /^cacete/, /^caceta/,
  /^vergao/, /^picao/, /^pintao/, /^pintudo/,
  /^xaninha/, /^grelo/,
  /^sarrad/, /^sarrar/,
  /^escroto/,
  /^carai/,
  /^dick/, /^cock/, /^cunt/, /^slut/, /^shit/,
  /^tits?$/, /^boobs?$/,
  /^semen$/, /^esperma/,
];

/* nome colado terminando em vulgar (filhadaputa, xputa) */
const FINAIS: RegExp[] = [
  /(puta|puto)$/,
  /porr(a(?!da)|inha|ao|ona)/,
  /fod(?!astic)(a|inha|ao|ona)/,
];

export function nomeVulgar(nome: string): boolean {
  const tokenizar = (leet: boolean) =>
    normalizar(nome, leet).split(/[^a-z]+/).filter(Boolean);
  const tokens = [...tokenizar(true), ...tokenizar(false)];
  const colados = [tokenizar(true).join(""), tokenizar(false).join("")];
  if (!colados[0] && !colados[1]) return false;
  if (colados.some((c) => LIBERADOS.has(c) || LIBERADOS.has(colapsar(c)))) {
    return false;
  }
  /* testa a forma como veio e a forma com letra repetida
     colapsada (puuuta vira puta; porra continua porra na
     forma original) */
  const formas = new Set<string>([
    ...tokens,
    ...tokens.map(colapsar),
    ...colados,
    ...colados.map(colapsar),
  ]);
  for (const forma of formas) {
    if (PALAVRAS.has(forma)) return true;
    if (PEDACOS.some((p) => forma.includes(p))) return true;
    if (COMECOS.some((r) => r.test(forma))) return true;
  }
  if (FINAIS.some((r) => colados.some((c) => r.test(c) || r.test(colapsar(c))))) {
    return true;
  }
  return false;
}

/* o que está errado no nome, se tiver algo: vulgar (inclui
   disfarce com número/símbolo, tipo put4), número ou caractere
   especial (símbolo, emoji, underline, ponto, traço...). Só
   letra passa — acento conta como letra — e, com espaco,
   espaço entre palavras também (nome do herói; usuário de
   conta é sem espaço). Nome vazio não é problema aqui: quem
   chama decide a mensagem de "escreva um nome". */
export type ProblemaNome = "vulgar" | "numero" | "especial";

export function problemaNome(
  nome: string,
  opcoes?: { espaco?: boolean },
): ProblemaNome | null {
  /* NFC junta o acento digitado separado (a + ~) na letra
     só (ã), para não barrar nome certo por causa do teclado */
  const limpo = nome.normalize("NFC").trim();
  if (!limpo) return null;
  if (nomeVulgar(limpo)) return "vulgar";
  if (/\p{N}/u.test(limpo)) return "numero";
  const permitido = opcoes?.espaco === false
    ? /^\p{L}+$/u
    : /^\p{L}+(?: +\p{L}+)*$/u;
  if (!permitido.test(limpo)) return "especial";
  return null;
}

/* recado da recusa, igual na tela e no servidor */
export function mensagemNome(
  problema: ProblemaNome,
  alvo: "heroi" | "usuario",
): string {
  if (alvo === "heroi") {
    if (problema === "vulgar") {
      return "Esse nome não pode, cara. Escolhe outro nome pro herói, sem nome vulgar.";
    }
    if (problema === "numero") {
      return "Esse nome não pode, cara. Escolhe outro nome pro herói, sem número — só letras.";
    }
    return "Esse nome não pode, cara. Escolhe outro nome pro herói, sem caractere especial — só letras.";
  }
  if (problema === "vulgar") {
    return "Esse usuário não pode, cara. Escolhe outro nome, sem nome vulgar.";
  }
  if (problema === "numero") {
    return "Esse usuário não pode, cara. Escolhe outro nome, sem número — só letras.";
  }
  return "Esse usuário não pode, cara. Escolhe outro nome, sem caractere especial e sem espaço — só letras.";
}

/* nome pronto para mostrar para os outros: fora da regra
   (vulgar, com número, com caractere especial ou vazio) vira
   o reserva, sem mexer no save de quem já tinha o nome */
export function nomeSeguro(nome: string, reserva = "Herói"): string {
  const limpo = nome.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!limpo || problemaNome(limpo)) return reserva;
  return limpo;
}
