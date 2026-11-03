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
