import type { SituacaoEstoque, TipoMovimentacao, TipoProduto } from '../../api/types';

export const TIPOS: { valor: TipoProduto; nome: string }[] = [
  { valor: 'PRODUTO', nome: 'Produto' },
  { valor: 'SERVICO', nome: 'Serviço' },
  { valor: 'KIT', nome: 'Kit / combo' },
];

export function nomeDoTipo(tipo: TipoProduto): string {
  return TIPOS.find((t) => t.valor === tipo)?.nome ?? tipo;
}

export const UNIDADES: { valor: string; nome: string }[] = [
  { valor: 'UN', nome: 'Unidade (UN)' },
  { valor: 'KG', nome: 'Quilo (KG)' },
  { valor: 'G', nome: 'Grama (G)' },
  { valor: 'L', nome: 'Litro (L)' },
  { valor: 'ML', nome: 'Mililitro (ML)' },
  { valor: 'M', nome: 'Metro (M)' },
  { valor: 'M2', nome: 'Metro quadrado (M²)' },
  { valor: 'CX', nome: 'Caixa (CX)' },
  { valor: 'PCT', nome: 'Pacote (PCT)' },
  { valor: 'DZ', nome: 'Dúzia (DZ)' },
  { valor: 'H', nome: 'Hora (H)' },
];

export const SITUACOES: Record<SituacaoEstoque, { nome: string; classe: string }> = {
  OK: { nome: 'Normal', classe: 'selo selo-ok' },
  BAIXO: { nome: 'Estoque baixo', classe: 'selo selo-aviso' },
  ZERADO: { nome: 'Zerado', classe: 'selo selo-off' },
  SEM_CONTROLE: { nome: 'Sem controle', classe: 'selo' },
};

export const MOTIVOS: Record<TipoMovimentacao, { valor: string; nome: string }[]> = {
  BAIXA_INTERNA: [
    { valor: 'CONSUMO_INTERNO', nome: 'Consumo interno' },
    { valor: 'PERDA', nome: 'Perda' },
    { valor: 'AVARIA', nome: 'Avaria / quebra' },
    { valor: 'VENCIMENTO', nome: 'Vencimento' },
    { valor: 'OUTROS', nome: 'Outros' },
  ],
  ENTRADA: [
    { valor: 'REPOSICAO', nome: 'Reposição' },
    { valor: 'DEVOLUCAO', nome: 'Devolução' },
    { valor: 'AJUSTE_CONTAGEM', nome: 'Ajuste de contagem' },
    { valor: 'OUTROS', nome: 'Outros' },
  ],
};

const TODOS_MOTIVOS: Record<string, string> = {
  ESTOQUE_INICIAL: 'Estoque inicial',
  CONSUMO_INTERNO: 'Consumo interno',
  PERDA: 'Perda',
  AVARIA: 'Avaria / quebra',
  VENCIMENTO: 'Vencimento',
  REPOSICAO: 'Reposição',
  DEVOLUCAO: 'Devolução',
  AJUSTE_CONTAGEM: 'Ajuste de contagem',
  VENDA: 'Venda',
  CANCELAMENTO_VENDA: 'Cancelamento de venda',
  OUTROS: 'Outros',
};

export function nomeDoMotivo(motivo: string): string {
  return TODOS_MOTIVOS[motivo] ?? motivo;
}

export function nomeDoMovimento(tipo: string): string {
  switch (tipo) {
    case 'ENTRADA':
      return 'Entrada';
    case 'BAIXA_INTERNA':
      return 'Baixa interna';
    case 'VENDA':
      return 'Venda';
    case 'ESTORNO_VENDA':
      return 'Estorno de venda';
    default:
      return tipo;
  }
}

/** Movimentacoes que somam ao estoque (as demais tiram). */
export function entraNoEstoque(tipo: string): boolean {
  return tipo === 'ENTRADA' || tipo === 'ESTORNO_VENDA';
}
