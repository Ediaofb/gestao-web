import type { Sessao } from '../api/types';

// A sessao fica na memoria e tambem no sessionStorage, que sobrevive a um F5 mas
// some quando a aba e fechada. Se o navegador bloquear o armazenamento, o sistema
// continua funcionando: so pede o login de novo ao recarregar a pagina.

const CHAVE = 'gestao.sessao';

let atual: Sessao | null = null;

function apagarArmazenamento(): void {
  try {
    sessionStorage.removeItem(CHAVE);
  } catch {
    // sem armazenamento disponivel: nada a fazer
  }
}

export function carregarSessao(): Sessao | null {
  if (!atual) {
    try {
      const bruto = sessionStorage.getItem(CHAVE);
      if (bruto) {
        atual = JSON.parse(bruto) as Sessao;
      }
    } catch {
      atual = null;
    }
  }
  if (atual && atual.expiraEm > Date.now()) {
    return atual;
  }
  atual = null;
  apagarArmazenamento();
  return null;
}

export function salvarSessao(sessao: Sessao): void {
  atual = sessao;
  try {
    sessionStorage.setItem(CHAVE, JSON.stringify(sessao));
  } catch {
    // sem armazenamento disponivel: a sessao vale so ate recarregar a pagina
  }
}

export function limparSessao(): void {
  atual = null;
  apagarArmazenamento();
}

export function tokenAtual(): string | null {
  return carregarSessao()?.token ?? null;
}
