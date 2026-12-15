/* Verificação com dois clientes (contextos separados) via CDP.
   Uso: VALE_BASE=https://reino-de-prisma.vercel.app bun teste-dois-clientes.ts
   Requer Chromium headless com --remote-debugging-port=9231. */
const BASE = process.env.VALE_BASE ?? "http://127.0.0.1:8791";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const version = await (await fetch("http://127.0.0.1:9231/json/version")).json();
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map<number, (v: any) => void>();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(String(ev.data));
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)!(msg); pending.delete(msg.id); }
});
function send(method: string, params: any = {}, sessionId?: string): Promise<any> {
  const id = ++seq;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function newClient(name: string, vocation: string, x: number) {
  const ctx = await send("Target.createBrowserContext");
  const target = await send("Target.createTarget", { url: "about:blank", browserContextId: ctx.result.browserContextId });
  const attach = await send("Target.attachToTarget", { targetId: target.result.targetId, flatten: true });
  const sessionId = attach.result.sessionId;
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);
  await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 2, mobile: true }, sessionId);
  const hero = {
    name, gender: "masculino", hair: "#3a2410", outfit: "#2e6fd8", vocation,
    style: "coelho", outfitChosen: true, goldenChosen: true, rabbitChosen: true,
    level: 9, xp: 0, hp: vocation === "mago" ? 120 : 150,
    maxHp: vocation === "mago" ? 158 : 186, mp: 60, maxMp: 72, gold: 100, potions: 2,
    equipped: {
      arma: vocation === "mago" ? "cajado-cristal" : "espada-amanhecer",
      elmo: "elmo-couro", armadura: "armadura-leve", escudo: "escudo-carvalho",
      botas: "botas-viagem", acessorio: "amuleto-madeira",
    },
    bagEquip: [],
  };
  const save = {
    v: 1, hero,
    progress: { quest: 3, herbs: 0, herbsQuest: 3, crystals: 0, crystalsQuest: 0, kills: 0, questKills: 0, bossDefeated: false },
    area: "floresta", x, y: 860,
    companion: { active: true, waiting: false, waitingArea: "vila", hp: 55 }, chat: [],
  };
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `localStorage.setItem('vale-do-amanhecer:slots:v2', ${JSON.stringify(JSON.stringify([save, null, null]))});`,
  }, sessionId);
  await send("Page.navigate", { url: BASE + "/" }, sessionId);
  return { name, sessionId };
}
async function ev(c: any, expression: string): Promise<any> {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, c.sessionId);
  if (r.result?.exceptionDetails) throw new Error(`${c.name}: ${JSON.stringify(r.result.exceptionDetails).slice(0, 400)}`);
  return r.result?.result?.value;
}
const text = (c: any) => ev(c, "document.body.innerText");
async function waitFor(c: any, needle: string, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const t = await text(c).catch(() => "");
    if (t && t.includes(needle)) return t;
    await sleep(500);
  }
  throw new Error(`${c.name}: timeout esperando "${needle}". Tela: ${(await text(c)).slice(0, 600)}`);
}
async function clickText(c: any, needle: string) {
  const ok = await ev(c, `(() => {
    const els = [...document.querySelectorAll('button')];
    const el = els.find(e => (e.getAttribute('aria-label')||'').includes(${JSON.stringify(needle)})
      || e.innerText.trim() === ${JSON.stringify(needle)} || e.innerText.includes(${JSON.stringify(needle)}));
    if (!el) return false; el.click(); return true; })()`);
  if (!ok) throw new Error(`${c.name}: botão "${needle}" não encontrado. Tela: ${(await text(c)).slice(0, 600)}`);
}
const A = await newClient("PrimoA", "guerreiro", 400);
const B = await newClient("PrimoB", "mago", 470);
for (const c of [A, B]) {
  await waitFor(c, "JOGAR"); await clickText(c, "JOGAR");
  await waitFor(c, "Selecione o personagem"); await clickText(c, "JOGAR");
  await waitFor(c, "Online:"); console.log(c.name, "entrou no mapa");
}
await sleep(2500);
console.log("A online:", (await text(A)).match(/Online: \d+/)?.[0]);
await clickText(A, "Abrir chat global");
await waitFor(A, "PrimoB");
await ev(A, `(() => {
  const btns = [...document.querySelectorAll('button')].filter(e => e.innerText.includes('Convidar'));
  const btn = btns.find(e => (e.closest('li,div,span')?.innerText || '').includes('PrimoB')) || btns[0];
  btn.click(); return true; })()`);
console.log("A convidou B");
await waitFor(B, "te convidou para o grupo");
await clickText(B, "Aceitar");
await waitFor(B, "GRUPO · 2/3"); await waitFor(A, "GRUPO · 2/3");
console.log("grupo formado nos dois");
await clickText(A, "Fechar chat global");
await ev(A, `window.dispatchEvent(new KeyboardEvent('keydown',{key:'w'}))`);
await sleep(4500);
await ev(A, `window.dispatchEvent(new KeyboardEvent('keyup',{key:'w'}))`);
await waitFor(A, "Batalha em grupo", 15000);
await waitFor(B, "Batalha em grupo", 15000);
console.log("batalha em grupo nos dois");
for (let i = 0; i < 16; i++) {
  const t1 = await text(A); const t2 = await text(B);
  if (t1.includes("Vitória do grupo") && t2.includes("Vitória do grupo")) break;
  for (const c of [A, B]) {
    const can = await ev(c, `(() => { const b=[...document.querySelectorAll('button')].find(e=>e.innerText.includes('Atacar')); return !!b && !b.disabled; })()`);
    if (can) { await clickText(c, "Atacar"); console.log(c.name, "atacou"); await sleep(1600); }
  }
  await sleep(700);
}
console.log("A fim:", (await text(A)).slice(0, 500).replace(/\n+/g, " | "));
console.log("B fim:", (await text(B)).slice(0, 500).replace(/\n+/g, " | "));
for (const c of [A, B]) {
  const save = await ev(c, `JSON.parse(localStorage.getItem('vale-do-amanhecer:slots:v2'))[0]`);
  console.log(c.name, "save: gold", save.hero.gold, "xp", save.hero.xp,
    "kills", save.progress.kills, "questKills", save.progress.questKills, "bag", JSON.stringify(save.hero.bagEquip));
  await clickText(c, "Continuar explorando").catch(() => {});
}
await sleep(1000);
await clickText(B, "Sair do grupo");
await sleep(1500);
console.log("B saiu; A ainda vê grupo?", (await text(A)).includes("GRUPO ·"));
for (const c of [A, B]) await ev(c, "location.href='about:blank'").catch(() => {});
await sleep(1000);
ws.close();
console.log("TESTE OK");
