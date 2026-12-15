/* Versão pública do Vale do Amanhecer.
   - Sem conta: os personagens vivem no localStorage deste
     aparelho (chaves novas v3 do reset geral; saves antigos são
     ignorados e todo mundo começa do zero).
   - Com conta (opcional): login/senha em /api/conta (Neon),
     mesmo formato de chamadas da fase teste — registerAccount,
     loginAccount, getAccountSave, saveAccountGame,
     logoutAccount. Jogar sem conta é o caminho normal.
   - Pedidos: cópia local na aba Pedidos; o envio de verdade é
     src/pedidos.ts -> api/pedidos.js. */

export const SAVE_KEY = "vale-do-amanhecer:v3:save";
const REQUESTS_KEY = "vale-do-amanhecer:v3:pedidos";
const REQUESTS_MAX = 100;

interface ChangeRequest {
  id: number;
  text: string;
  status: "pendente" | "concluido";
  areaId: string;
  areaName: string;
  posX: number;
  posY: number;
  questStage: number;
  objective: string;
  heroName: string;
  heroLevel: number;
  createdAt: string;
  completedAt: string | null;
}

export interface AccountResult {
  ok: boolean;
  token: string | null;
  username: string | null;
  data: string | null;
  savedAt: number | null;
  conflict: boolean;
  error: string | null;
}

function readRequests(): ChangeRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (r): r is ChangeRequest =>
        !!r && typeof r === "object" &&
        typeof (r as ChangeRequest).id === "number" &&
        typeof (r as ChangeRequest).text === "string",
    );
  } catch {
    return [];
  }
}

function writeRequests(requests: ChangeRequest[]): void {
  try {
    localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests.slice(0, REQUESTS_MAX)));
  } catch { /* ignore */ }
}

/* Conta: erro de rede/servidor LANÇA (o jogo mantém a sessão e o
   save local e tenta de novo depois); erro de login/sessão volta
   como { ok: false, error } no mesmo formato da fase teste. */
async function conta(action: string, args: Record<string, unknown>): Promise<AccountResult> {
  const res = await fetch("/api/conta", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...args }),
  });
  const data = (await res.json().catch(() => null)) as Partial<AccountResult> | null;
  if (!data || res.status >= 500) {
    throw new Error("conta-indisponivel");
  }
  return {
    ok: data.ok === true,
    token: typeof data.token === "string" ? data.token : null,
    username: typeof data.username === "string" ? data.username : null,
    data: typeof data.data === "string" ? data.data : null,
    savedAt: typeof data.savedAt === "number" ? data.savedAt : null,
    conflict: data.conflict === true,
    error: typeof data.error === "string" ? data.error : null,
  };
}

export const api = {
  async getSave(_args: Record<string, never>): Promise<{ data: string | null }> {
    try {
      return { data: localStorage.getItem(SAVE_KEY) };
    } catch {
      return { data: null };
    }
  },

  async saveGame(args: { data: string }): Promise<{ ok: boolean }> {
    try { localStorage.setItem(SAVE_KEY, args.data); } catch { /* ignore */ }
    return { ok: true };
  },

  async resetGame(_args: Record<string, never>): Promise<{ ok: boolean }> {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("vale-do-amanhecer:v3:")) localStorage.removeItem(key);
      }
    } catch { /* ignore */ }
    return { ok: true };
  },

  registerAccount(args: {
    username: string;
    password: string;
    data?: string | null;
    savedAt?: number;
  }): Promise<AccountResult> {
    return conta("registerAccount", { ...args });
  },

  loginAccount(args: { username: string; password: string }): Promise<AccountResult> {
    return conta("loginAccount", { ...args });
  },

  getAccountSave(args: { token: string }): Promise<AccountResult> {
    return conta("getAccountSave", { ...args });
  },

  saveAccountGame(args: {
    token: string;
    data: string;
    savedAt: number;
  }): Promise<AccountResult> {
    return conta("saveAccountGame", { ...args });
  },

  async logoutAccount(args: { token: string }): Promise<{ ok: boolean }> {
    const res = await conta("logoutAccount", { ...args });
    return { ok: res.ok };
  },

  async createChangeRequest(args: {
    text: string;
    areaId: string;
    areaName: string;
    posX: number;
    posY: number;
    questStage: number;
    objective: string;
    heroName: string;
    heroLevel: number;
  }): Promise<{ request: ChangeRequest }> {
    const request: ChangeRequest = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      text: args.text.slice(0, 500),
      status: "pendente",
      areaId: args.areaId,
      areaName: args.areaName,
      posX: args.posX,
      posY: args.posY,
      questStage: args.questStage,
      objective: args.objective,
      heroName: args.heroName,
      heroLevel: args.heroLevel,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    writeRequests([request, ...readRequests()]);
    return { request };
  },

  async listChangeRequests(
    _args: Record<string, never>,
  ): Promise<{ requests: ChangeRequest[] }> {
    const requests = readRequests().sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id,
    );
    return { requests };
  },

  async deleteChangeRequest(args: { id: number }): Promise<{ ok: boolean }> {
    const before = readRequests();
    const after = before.filter((r) => !(r.id === args.id && r.status === "pendente"));
    if (after.length === before.length) return { ok: false };
    writeRequests(after);
    return { ok: true };
  },
};
