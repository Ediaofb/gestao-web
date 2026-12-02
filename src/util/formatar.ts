/**
 * O backend grava o ultimo acesso em UTC, sem indicar o fuso (ex.: "2026-10-23T23:04:37").
 * Aqui acrescentamos o "Z" para o navegador converter para o horario local de quem esta vendo.
 */
export function formatarDataHora(iso: string | null): string {
  if (!iso) {
    return 'Nunca';
  }
  const data = new Date(/(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(data.getTime())) {
    return iso;
  }
  return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const quantidade = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export function formatarMoeda(valor: number | null | undefined): string {
  return valor == null ? '—' : moeda.format(valor);
}

export function formatarQuantidade(valor: number | null | undefined): string {
  return valor == null ? '—' : quantidade.format(valor);
}

export function formatarPercentual(valor: number | null | undefined): string {
  return valor == null ? '—' : `${quantidade.format(valor)}%`;
}

/**
 * Le um numero digitado no formato brasileiro ("12,5", "1.234,56") ou com ponto ("12.5").
 * Devolve null se estiver vazio ou invalido.
 */
export function lerNumero(texto: string): number | null {
  let t = texto.trim().replace(/\s/g, '');
  if (!t) {
    return null;
  }
  if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.');
  }
  if (!/^-?\d+(\.\d+)?$/.test(t)) {
    return null;
  }
  return Number(t);
}

/** Mostra um numero em um campo de texto, com virgula decimal ("12,5"). */
export function numeroParaCampo(valor: number | null | undefined): string {
  return valor == null ? '' : String(valor).replace('.', ',');
}

/** Arredonda para 2 casas como o backend (meio para cima). */
export function arredondar2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/** Preco de venda a partir do custo e da margem (percentual sobre o custo). */
export function vendaPelaMargem(custo: number, margem: number): number {
  return arredondar2(custo * (1 + margem / 100));
}

/** Margem (percentual sobre o custo) a partir de custo e venda; null se o custo for zero. */
export function margemPeloPreco(custo: number, venda: number): number | null {
  return custo > 0 ? arredondar2(((venda - custo) * 100) / custo) : null;
}

/** Minusculas e sem acentos, para busca ("cafe" encontra "Café"). */
export function normalizarBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** CPF (000.000.000-00) ou CNPJ (00.000.000/0000-00) a partir dos digitos; outro tamanho volta como veio. */
export function formatarDocumento(digitos: string | null): string {
  if (!digitos) {
    return '—';
  }
  if (digitos.length === 11) {
    return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (digitos.length === 14) {
    return digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return digitos;
}

/** "2026-11-14" -> "14/11/2026", sem passar por fuso horario (e uma data de calendario). */
export function formatarData(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const [ano, mes, dia] = iso.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

/** Dia e mes do aniversario: "2026-11-14" -> "14/11". */
export function formatarAniversario(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const [, mes, dia] = iso.split('-');
  return mes && dia ? `${dia}/${mes}` : iso;
}

/** Mes (1-12) de uma data "aaaa-mm-dd"; null se nao houver. */
export function mesDaData(iso: string | null): number | null {
  if (!iso) {
    return null;
  }
  const mes = Number(iso.split('-')[1]);
  return Number.isInteger(mes) ? mes : null;
}

/** Link do WhatsApp (assume Brasil quando o numero vem sem o codigo do pais). */
export function linkWhatsApp(telefone: string | null): string | null {
  const digitos = (telefone ?? '').replace(/\D/g, '');
  if (digitos.length < 10) {
    return null;
  }
  const completo = digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${completo}`;
}

/** Link para o mapa: o que o usuario colou ou, se nao houver, uma busca pelo endereco. */
export function linkMapa(c: {
  localizacaoUrl: string | null;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}): string | null {
  if (c.localizacaoUrl) {
    return c.localizacaoUrl;
  }
  const endereco = [
    [c.logradouro, c.numero].filter(Boolean).join(', '),
    c.bairro,
    [c.cidade, c.uf].filter(Boolean).join(' - '),
  ]
    .filter(Boolean)
    .join(', ');
  return endereco ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}` : null;
}

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

/** Data de hoje (no horario do computador) como "aaaa-mm-dd", sem passar pelo UTC. */
export function hojeISO(): string {
  return dataISO(new Date());
}

export function dataISO(data: Date): string {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
}

/** "aaaa-mm-dd" de alguns dias atras (ou a frente, se negativo). */
export function diasAtrasISO(dias: number): string {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return dataISO(d);
}

/** Primeiro dia do mes atual, "aaaa-mm-01". */
export function inicioDoMesISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-01`;
}
