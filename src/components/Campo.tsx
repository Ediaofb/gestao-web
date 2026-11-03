import type { ReactNode } from 'react';

/** Rotulo + campo + mensagem de erro. O rotulo envolve o campo, entao clicar nele foca o campo. */
export function Campo({
  rotulo,
  erro,
  children,
}: {
  rotulo: string;
  erro?: string;
  children: ReactNode;
}) {
  return (
    <label className="campo">
      <span className="campo-rotulo">{rotulo}</span>
      {children}
      {erro && <span className="campo-erro">{erro}</span>}
    </label>
  );
}
