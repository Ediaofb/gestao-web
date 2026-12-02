// Calculos da venda. Tudo em CENTAVOS (numeros inteiros) para nao ter erro de arredondamento,
// com as mesmas regras do backend (arredondamento "meio para cima" em 2 casas).

import type { FormaPagamento, TipoDesconto } from '../api/types';

export function paraCentavos(reais: number): number {
  return Math.round(reais * 100);
}

export function emReais(centavos: number): number {
  return centavos / 100;
}

/** Valor bruto de uma linha: quantidade (ate 3 casas) x preco (2 casas), em centavos. */
export function brutoEmCentavos(quantidade: number, preco: number): number {
  const milesimos = Math.round(quantidade * 1000);
  const centavos = paraCentavos(preco);
  return Math.floor((milesimos * centavos + 500) / 1000);
}

/** Desconto em centavos sobre uma base em centavos. PERCENTUAL: ate 2 casas decimais. */
export function descontoEmCentavos(tipo: TipoDesconto, valor: number, baseCentavos: number): number {
  if (!(valor > 0)) {
    return 0;
  }
  if (tipo === 'PERCENTUAL') {
    return Math.floor((baseCentavos * Math.round(valor * 100) + 5000) / 10000);
  }
  return paraCentavos(valor);
}

export interface EntradaLinha {
  /** Numeros ja lidos; null = campo vazio ou invalido. */
  quantidade: number | null;
  preco: number | null;
  descontoTipo: TipoDesconto;
  desconto: number | null;
}

export interface LinhaCalculada {
  brutoCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  /** Mensagem quando a linha nao pode ser vendida como esta. */
  erro: string | null;
}

export function calcularLinha(l: EntradaLinha): LinhaCalculada {
  if (l.quantidade === null || !(l.quantidade > 0)) {
    return { brutoCentavos: 0, descontoCentavos: 0, totalCentavos: 0, erro: 'Informe a quantidade' };
  }
  if (l.preco === null || l.preco < 0) {
    return { brutoCentavos: 0, descontoCentavos: 0, totalCentavos: 0, erro: 'Informe o preço' };
  }
  const bruto = brutoEmCentavos(l.quantidade, l.preco);
  const desconto = descontoEmCentavos(l.descontoTipo, l.desconto ?? 0, bruto);
  if (l.descontoTipo === 'PERCENTUAL' && (l.desconto ?? 0) > 100) {
    return { brutoCentavos: bruto, descontoCentavos: 0, totalCentavos: bruto, erro: 'Desconto acima de 100%' };
  }
  if (desconto > bruto) {
    return { brutoCentavos: bruto, descontoCentavos: 0, totalCentavos: bruto, erro: 'Desconto maior que o valor' };
  }
  return { brutoCentavos: bruto, descontoCentavos: desconto, totalCentavos: bruto - desconto, erro: null };
}

export interface ResumoVenda {
  subtotalCentavos: number;
  descontoVendaCentavos: number;
  totalCentavos: number;
  erroDesconto: string | null;
}

/** Soma as linhas ja calculadas e aplica o desconto da venda inteira. */
export function calcularVenda(
  linhas: LinhaCalculada[],
  descontoTipo: TipoDesconto,
  descontoValor: number | null,
): ResumoVenda {
  const subtotal = linhas.reduce((soma, l) => soma + l.totalCentavos, 0);
  const valor = descontoValor ?? 0;
  const desconto = descontoEmCentavos(descontoTipo, valor, subtotal);
  if (descontoTipo === 'PERCENTUAL' && valor > 100) {
    return { subtotalCentavos: subtotal, descontoVendaCentavos: 0, totalCentavos: subtotal, erroDesconto: 'Desconto acima de 100%' };
  }
  if (desconto > subtotal) {
    return { subtotalCentavos: subtotal, descontoVendaCentavos: 0, totalCentavos: subtotal, erroDesconto: 'Desconto maior que o total' };
  }
  return {
    subtotalCentavos: subtotal,
    descontoVendaCentavos: desconto,
    totalCentavos: subtotal - desconto,
    erroDesconto: null,
  };
}

export interface PagamentoLido {
  forma: FormaPagamento;
  /** null = vazio ou invalido */
  valor: number | null;
}

export interface SituacaoPagamento {
  pagoCentavos: number;
  faltaCentavos: number;
  trocoCentavos: number;
  /** Mensagem quando o pagamento nao fecha a venda; null = pode finalizar. */
  problema: string | null;
}

/**
 * Confere os pagamentos contra o total. Troco so existe se houver dinheiro suficiente para
 * devolver; venda de valor zero nao tem pagamento.
 */
export function situacaoDoPagamento(
  totalCentavos: number,
  pagamentos: PagamentoLido[],
  temCliente: boolean,
): SituacaoPagamento {
  let pago = 0;
  let dinheiro = 0;
  let invalido = false;
  let fiadoSemCliente = false;
  for (const p of pagamentos) {
    if (p.valor === null || !(p.valor > 0)) {
      invalido = true;
      continue;
    }
    const c = paraCentavos(p.valor);
    pago += c;
    if (p.forma === 'DINHEIRO') dinheiro += c;
    if (p.forma === 'FIADO' && !temCliente) fiadoSemCliente = true;
  }
  const falta = Math.max(totalCentavos - pago, 0);
  const troco = Math.max(pago - totalCentavos, 0);

  let problema: string | null = null;
  if (invalido) {
    problema = 'Preencha o valor de todos os pagamentos (ou remova a linha)';
  } else if (fiadoSemCliente) {
    problema = 'Venda no fiado precisa de cliente identificado';
  } else if (totalCentavos === 0) {
    problema = pagamentos.length > 0 ? 'Venda sem valor a pagar não tem pagamento' : null;
  } else if (pagamentos.length === 0) {
    problema = 'Informe a forma de pagamento';
  } else if (falta > 0) {
    problema = 'Pagamento insuficiente';
  } else if (troco > dinheiro) {
    problema = 'Só é possível dar troco quando há pagamento em dinheiro';
  }
  return { pagoCentavos: pago, faltaCentavos: falta, trocoCentavos: troco, problema };
}
