/* Pedidos de alteração de dentro do jogo: botão Pedidos no mapa ou
   "pedido: ..." no chat. Vai para o servidor (api/pedidos.js) com o
   mesmo token de aparelho do multiplayer e o contexto do personagem;
   de lá o Cauã recebe o aviso. Sem token na resposta, sem conta. */
import type { AreaId } from "./game";
import { deviceToken } from "./multiplayer";

export type PedidoResult =
  | { ok: true; reason?: never }
  | { ok: false; reason: "spam" | "daily-limit" | "invalid" | "offline" };

export async function sendPedido(args: {
  text: string;
  name: string;
  level: number;
  vocation: string;
  area: AreaId;
}): Promise<PedidoResult> {
  try {
    const res = await fetch("/api/pedidos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: deviceToken(), ...args }),
    });
    if (res.ok) return { ok: true };
    let error = "";
    try {
      const data = (await res.json()) as { error?: string };
      error = String(data.error ?? "");
    } catch { /* segue pelo status */ }
    if (res.status === 429 && error === "daily-limit") {
      return { ok: false, reason: "daily-limit" };
    }
    if (res.status === 429) return { ok: false, reason: "spam" };
    if (res.status === 400) return { ok: false, reason: "invalid" };
    return { ok: false, reason: "offline" };
  } catch {
    return { ok: false, reason: "offline" };
  }
}
