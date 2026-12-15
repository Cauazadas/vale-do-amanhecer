import type { ReactNode } from "react";

/* Tela cheia do jogo no navegador comum: o mapa ocupa o espaço que
   sobra (Fill) e a faixa de status fica embaixo, sempre visível. */
export function OneScreen({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
  maxWidth?: string;
}) {
  return (
    <div className={`flex h-dvh w-full flex-col ${className}`}>{children}</div>
  );
}

OneScreen.Fill = function Fill({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`min-h-0 flex-1 ${className}`}>{children}</div>;
};
