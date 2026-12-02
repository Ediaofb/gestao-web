import type { FormaPagamento, StatusVenda } from '../../api/types';

export const FORMAS: { valor: FormaPagamento; nome: string }[] = [
  { valor: 'DINHEIRO', nome: 'Dinheiro' },
  { valor: 'PIX', nome: 'Pix' },
  { valor: 'DEBITO', nome: 'Cartão de débito' },
  { valor: 'CREDITO', nome: 'Cartão de crédito' },
  { valor: 'FIADO', nome: 'Fiado (a receber)' },
];

export function nomeDaForma(forma: string): string {
  return FORMAS.find((f) => f.valor === forma)?.nome ?? forma;
}

export const STATUS: Record<StatusVenda, { nome: string; classe: string }> = {
  CONCLUIDA: { nome: 'Concluída', classe: 'selo selo-ok' },
  CANCELADA: { nome: 'Cancelada', classe: 'selo selo-off' },
};
