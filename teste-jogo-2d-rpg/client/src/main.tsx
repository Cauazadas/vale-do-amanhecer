import { spaceQueryClient } from "@hatch/space-sdk/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { iniciarRotacao } from "./rotacao";
import "./theme.css";

/* Girar o celular gira o jogo: dentro do app a viewport fica
   em pé mesmo com o iPhone deitado, então quem gira é o
   próprio jogo — o .vale-palco abaixo é o container que o
   rotacao.ts gira por conta própria quando o aparelho deita
   (interface deitada da foto junto, toques acompanhando).
   Em pé, o palco é um bloco comum e vale a adaptação em duas
   faixas do theme.css. */
iniciarRotacao();

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// If you edit this file: keep `<QueryClientProvider client={spaceQueryClient}>`
// wrapping the app (every space shares the SDK's QueryClient), and keep
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div. The SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets (notches, gesture bars, etc.), correct viewport sizing, and the
// hosting header/chrome offsets — dropping either breaks layout silently.
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <div className="vale-palco">
          <App />
        </div>
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
