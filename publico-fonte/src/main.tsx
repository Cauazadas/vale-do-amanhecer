import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { iniciarRotacao } from "./rotacao";
import "./theme.css";

/* Girar o celular gira o jogo (mesmo palco do teste): o
   .vale-palco é o container que o rotacao.ts gira quando o
   aparelho deita; em pé, vale a adaptação do theme.css. */
iniciarRotacao();

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("missing root element");
}

createRoot(rootEl).render(
  <StrictMode>
    <div className="vale-palco">
      <App />
    </div>
  </StrictMode>,
);
