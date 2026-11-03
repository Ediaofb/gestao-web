import { useEffect, type ReactNode } from 'react';

export function Modal({
  titulo,
  aoFechar,
  children,
}: {
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
}) {
  // Esc fecha a janela.
  useEffect(() => {
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        aoFechar();
      }
    }
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [aoFechar]);

  return (
    <div
      className="modal-fundo"
      onMouseDown={(evento) => {
        // so fecha se o clique foi no fundo escuro, nao dentro da janela
        if (evento.target === evento.currentTarget) {
          aoFechar();
        }
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo">
        <h2 id="modal-titulo">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}
