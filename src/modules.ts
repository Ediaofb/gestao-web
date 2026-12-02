export interface ModuloInfo {
  /** Mesmo codigo usado no backend (tabela modulo). */
  codigo: string;
  nome: string;
  rota: string;
}

/** Ordem em que os modulos aparecem no menu lateral. */
export const MODULOS_MENU: ModuloInfo[] = [
  { codigo: 'DASHBOARD', nome: 'Dashboard', rota: '/' },
  { codigo: 'ESTOQUE', nome: 'Estoque', rota: '/estoque' },
  { codigo: 'PDV', nome: 'PDV', rota: '/pdv' },
  { codigo: 'CLIENTES', nome: 'Clientes', rota: '/clientes' },
  { codigo: 'FINANCEIRO', nome: 'Financeiro', rota: '/financeiro' },
  { codigo: 'COMPRAS', nome: 'Compras', rota: '/compras' },
  { codigo: 'COMERCIAL', nome: 'Comercial', rota: '/comercial' },
  { codigo: 'ADMINISTRACAO', nome: 'Administração', rota: '/administracao' },
];

/** Modulos que ainda nao tem tela propria: mostram "em construcao". */
export const MODULOS_EM_CONSTRUCAO: ModuloInfo[] = MODULOS_MENU.filter(
  (m) => m.codigo !== 'DASHBOARD' && m.codigo !== 'ADMINISTRACAO' && m.codigo !== 'ESTOQUE' && m.codigo !== 'CLIENTES' && m.codigo !== 'PDV',
);
