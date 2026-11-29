import { tokenAtual } from '../auth/session';

const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/+$/, '');

/** Erro devolvido pela API (ou falha de conexao, com status 0). */
export class ApiError extends Error {
  status: number;
  /** Erros por campo, quando o backend os informa (ex.: { email: "E-mail invalido" }). */
  campos?: Record<string, string>;

  constructor(status: number, mensagem: string, campos?: Record<string, string>) {
    super(mensagem);
    this.status = status;
    this.campos = campos;
  }
}

let aoExpirar: (() => void) | null = null;

/** Registra o que fazer quando o token deixa de valer (o AuthProvider faz o logout). */
export function registrarAoExpirar(funcao: (() => void) | null): void {
  aoExpirar = funcao;
}

function mensagemPadrao(status: number): string {
  switch (status) {
    case 400:
      return 'Dados inválidos.';
    case 403:
      return 'Você não tem permissão para esta ação.';
    case 404:
      return 'Registro não encontrado.';
    case 409:
      return 'Esta operação entra em conflito com dados já existentes.';
    default:
      return status >= 500 ? 'Erro interno do servidor.' : 'Não foi possível concluir a operação.';
  }
}

export function mensagemDeErro(erro: unknown): string {
  return erro instanceof ApiError ? erro.message : 'Ocorreu um erro inesperado.';
}

interface Opcoes {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  corpo?: unknown;
  /** false so no login, que ainda nao tem token. */
  autenticado?: boolean;
}

export async function requisitar<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const { metodo = 'GET', corpo, autenticado = true } = opcoes;

  const token = autenticado ? tokenAtual() : null;
  if (autenticado && !token) {
    aoExpirar?.();
    throw new ApiError(401, 'Sua sessão expirou. Entre novamente.');
  }

  const cabecalhos: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    cabecalhos.Authorization = `Bearer ${token}`;
  }
  if (corpo !== undefined) {
    cabecalhos['Content-Type'] = 'application/json';
  }

  const url = `${API_URL}${caminho.startsWith('/') ? caminho : `/${caminho}`}`;

  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique se a API está em execução.');
  }

  if (resposta.status === 401 && token) {
    aoExpirar?.();
    throw new ApiError(401, 'Sua sessão expirou. Entre novamente.');
  }
  if (resposta.status === 204) {
    return undefined as T;
  }

  const texto = await resposta.text();
  let dados: unknown = null;
  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = null;
    }
  }

  if (!resposta.ok) {
    const erro = (dados ?? {}) as { erro?: string; campos?: Record<string, string> };
    throw new ApiError(resposta.status, erro.erro ?? mensagemPadrao(resposta.status), erro.campos);
  }
  return dados as T;
}
