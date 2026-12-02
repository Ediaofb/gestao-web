import { requisitar } from './http';
import type {
  AtualizarUsuario,
  CatalogoItem,
  ClienteBusca,
  Cliente,
  ClienteRequest,
  ClienteResumo,
  EstoqueResumo,
  LoginResponse,
  ModuloDto,
  Movimentacao,
  MovimentacaoRequest,
  NovoUsuario,
  Permissao,
  Produto,
  ProdutoRequest,
  UsuarioDetalhe,
  UsuarioResumo,
  Venda,
  VendaRequest,
  VendaResumo,
} from './types';

export const authApi = {
  login: (email: string, senha: string) =>
    requisitar<LoginResponse>('/api/v1/auth/login', {
      metodo: 'POST',
      corpo: { email, senha },
      autenticado: false,
    }),
};

export const adminApi = {
  modulos: () => requisitar<ModuloDto[]>('/api/v1/admin/modulos'),

  usuarios: () => requisitar<UsuarioResumo[]>('/api/v1/admin/usuarios'),

  usuario: (id: number) => requisitar<UsuarioDetalhe>(`/api/v1/admin/usuarios/${id}`),

  criarUsuario: (dados: NovoUsuario) =>
    requisitar<UsuarioDetalhe>('/api/v1/admin/usuarios', { metodo: 'POST', corpo: dados }),

  atualizarUsuario: (id: number, dados: AtualizarUsuario) =>
    requisitar<UsuarioDetalhe>(`/api/v1/admin/usuarios/${id}`, { metodo: 'PUT', corpo: dados }),

  salvarPermissoes: (id: number, permissoes: Permissao[]) =>
    requisitar<UsuarioDetalhe>(`/api/v1/admin/usuarios/${id}/permissoes`, {
      metodo: 'PUT',
      corpo: { permissoes },
    }),

  redefinirSenha: (id: number, senha: string) =>
    requisitar<void>(`/api/v1/admin/usuarios/${id}/senha`, { metodo: 'PUT', corpo: { senha } }),
};

export const estoqueApi = {
  resumo: () => requisitar<EstoqueResumo>('/api/v1/estoque/resumo'),

  categorias: () => requisitar<string[]>('/api/v1/estoque/categorias'),

  produtos: () => requisitar<Produto[]>('/api/v1/estoque/produtos'),

  produto: (id: number) => requisitar<Produto>(`/api/v1/estoque/produtos/${id}`),

  criar: (dados: ProdutoRequest) =>
    requisitar<Produto>('/api/v1/estoque/produtos', { metodo: 'POST', corpo: dados }),

  atualizar: (id: number, dados: ProdutoRequest) =>
    requisitar<Produto>(`/api/v1/estoque/produtos/${id}`, { metodo: 'PUT', corpo: dados }),

  inativar: (id: number) =>
    requisitar<void>(`/api/v1/estoque/produtos/${id}`, { metodo: 'DELETE' }),

  reativar: (id: number) =>
    requisitar<Produto>(`/api/v1/estoque/produtos/${id}/reativar`, { metodo: 'POST' }),

  movimentacoes: (id: number) =>
    requisitar<Movimentacao[]>(`/api/v1/estoque/produtos/${id}/movimentacoes`),

  movimentar: (id: number, dados: MovimentacaoRequest) =>
    requisitar<Produto>(`/api/v1/estoque/produtos/${id}/movimentacoes`, {
      metodo: 'POST',
      corpo: dados,
    }),
};

export const clientesApi = {
  resumo: () => requisitar<ClienteResumo>('/api/v1/clientes/resumo'),

  listar: () => requisitar<Cliente[]>('/api/v1/clientes'),

  buscar: (id: number) => requisitar<Cliente>(`/api/v1/clientes/${id}`),

  criar: (dados: ClienteRequest) =>
    requisitar<Cliente>('/api/v1/clientes', { metodo: 'POST', corpo: dados }),

  atualizar: (id: number, dados: ClienteRequest) =>
    requisitar<Cliente>(`/api/v1/clientes/${id}`, { metodo: 'PUT', corpo: dados }),

  inativar: (id: number) => requisitar<void>(`/api/v1/clientes/${id}`, { metodo: 'DELETE' }),

  reativar: (id: number) =>
    requisitar<Cliente>(`/api/v1/clientes/${id}/reativar`, { metodo: 'POST' }),
};

export const pdvApi = {
  catalogo: () => requisitar<CatalogoItem[]>('/api/v1/pdv/catalogo'),

  clientes: () => requisitar<ClienteBusca[]>('/api/v1/pdv/clientes'),

  /** de/ate no formato aaaa-mm-dd. */
  vendas: (de: string, ate: string) =>
    requisitar<VendaResumo[]>(`/api/v1/pdv/vendas?de=${encodeURIComponent(de)}&ate=${encodeURIComponent(ate)}`),

  venda: (id: number) => requisitar<Venda>(`/api/v1/pdv/vendas/${id}`),

  vender: (dados: VendaRequest) =>
    requisitar<Venda>('/api/v1/pdv/vendas', { metodo: 'POST', corpo: dados }),

  cancelar: (id: number, motivo: string) =>
    requisitar<Venda>(`/api/v1/pdv/vendas/${id}/cancelar`, { metodo: 'POST', corpo: { motivo } }),
};
