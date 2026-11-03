// Formatos dos dados trocados com a API (espelham os DTOs do backend).

export type TipoUsuario = 'ADMIN' | 'COMUM';

/** Acoes de permissao, no formato usado pelo backend ("MODULO:ACAO"). */
export type Acao = 'VISUALIZAR' | 'CRIAR' | 'EDITAR' | 'EXCLUIR';

export interface UsuarioSessao {
  id: number;
  empresaId: number;
  nome: string;
  email: string;
  tipo: TipoUsuario;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  usuario: UsuarioSessao;
  permissoes: string[];
}

/** O que guardamos no navegador depois do login. */
export interface Sessao {
  token: string;
  /** Momento em que o token expira (milissegundos desde 1970). */
  expiraEm: number;
  usuario: UsuarioSessao;
  /** Ex.: ["ROLE_ADMIN", "ESTOQUE:VISUALIZAR", ...] */
  permissoes: string[];
}

export interface ModuloDto {
  id: number;
  codigo: string;
  nome: string;
}

/** Uma linha da grade de checkboxes. */
export interface Permissao {
  modulo: string;
  visualizar: boolean;
  criar: boolean;
  editar: boolean;
  excluir: boolean;
}

export interface UsuarioResumo {
  id: number;
  nome: string;
  email: string;
  tipo: TipoUsuario;
  ativo: boolean;
  ultimoAcesso: string | null;
}

export interface UsuarioDetalhe extends UsuarioResumo {
  permissoes: Permissao[];
}

export interface NovoUsuario {
  nome: string;
  email: string;
  senha: string;
  tipo: TipoUsuario;
}

export interface AtualizarUsuario {
  nome: string;
  email: string;
  tipo: TipoUsuario;
  ativo: boolean;
}
