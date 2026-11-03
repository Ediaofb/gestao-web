import { requisitar } from './http';
import type {
  AtualizarUsuario,
  LoginResponse,
  ModuloDto,
  NovoUsuario,
  Permissao,
  UsuarioDetalhe,
  UsuarioResumo,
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
