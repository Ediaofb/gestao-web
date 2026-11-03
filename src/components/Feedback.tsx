import type { ReactNode } from 'react';

export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <p className="carregando" role="status">
      {texto}
    </p>
  );
}

export function Alerta({
  tipo,
  children,
}: {
  tipo: 'sucesso' | 'erro' | 'info';
  children: ReactNode;
}) {
  return (
    <div className={`alerta alerta-${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function ErroCarregar({
  mensagem,
  aoTentarNovamente,
}: {
  mensagem: string;
  aoTentarNovamente: () => void;
}) {
  return (
    <div className="cartao">
      <Alerta tipo="erro">{mensagem}</Alerta>
      <button type="button" className="btn" onClick={aoTentarNovamente}>
        Tentar novamente
      </button>
    </div>
  );
}
