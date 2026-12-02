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

// ------------------------------ Estoque ------------------------------

export type TipoProduto = 'PRODUTO' | 'SERVICO' | 'KIT';
export type SituacaoEstoque = 'SEM_CONTROLE' | 'ZERADO' | 'BAIXO' | 'OK';

export interface KitItemDto {
  itemId: number;
  nome: string;
  codigo: string | null;
  tipo: TipoProduto;
  unidade: string;
  quantidade: number;
  valorCusto: number;
  valorVenda: number;
  /** Estoque atual do item (null para servico). */
  estoqueItem: number | null;
  ativo: boolean;
}

export interface Produto {
  id: number;
  tipo: TipoProduto;
  codigo: string | null;
  nome: string;
  categoria: string | null;
  unidade: string;
  valorCusto: number;
  valorVenda: number;
  /** Percentual sobre o custo; null quando o custo e zero. */
  margem: number | null;
  /** PRODUTO: estoque. KIT: quantos kits da para montar. SERVICO: null. */
  quantidade: number | null;
  quantidadeMinima: number;
  tamanho: string | null;
  cor: string | null;
  observacoes: string | null;
  ativo: boolean;
  situacao: SituacaoEstoque;
  /** So vem preenchido ao abrir um kit. */
  itens: KitItemDto[];
}

export interface KitItemRequest {
  itemId: number;
  quantidade: number;
}

export interface ProdutoRequest {
  tipo: TipoProduto;
  codigo: string | null;
  nome: string;
  categoria: string | null;
  unidade: string;
  valorCusto: number | null;
  /** Informe valorVenda OU margem. */
  valorVenda: number | null;
  margem: number | null;
  /** So na criacao (estoque inicial). */
  quantidade: number | null;
  quantidadeMinima: number | null;
  tamanho: string | null;
  cor: string | null;
  observacoes: string | null;
  itens: KitItemRequest[];
}

export interface EstoqueResumo {
  totalItens: number;
  itensZerados: number;
  estoqueBaixo: number;
  valorCustoEstoque: number;
  valorVendaEstoque: number;
}

export type TipoMovimentacao = 'ENTRADA' | 'BAIXA_INTERNA';

export interface MovimentacaoRequest {
  tipo: TipoMovimentacao;
  quantidade: number;
  motivo: string;
  observacao: string | null;
}

export interface Movimentacao {
  id: number;
  tipo: string;
  quantidade: number;
  quantidadeAnterior: number;
  quantidadePosterior: number;
  motivo: string;
  observacao: string | null;
  usuarioNome: string | null;
  /** UTC, sem indicar o fuso. */
  criadoEm: string;
}

// ------------------------------ Clientes ------------------------------

export type TipoPessoa = 'FISICA' | 'JURIDICA';

export interface Cliente {
  id: number;
  tipoPessoa: TipoPessoa;
  nome: string;
  /** So digitos. */
  documento: string | null;
  /** "aaaa-mm-dd" */
  dataNascimento: string | null;
  telefone: string | null;
  telefone2: string | null;
  email: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  localizacaoUrl: string | null;
  instagram: string | null;
  facebook: string | null;
  outrasRedes: string | null;
  observacoes: string | null;
  ativo: boolean;
}

export type ClienteRequest = Omit<Cliente, 'id' | 'ativo'>;

export interface ClienteResumo {
  totalAtivos: number;
  totalInativos: number;
  aniversariantesMes: number;
  aniversariantesHoje: number;
}

// ------------------------------ PDV ------------------------------

export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'DEBITO' | 'CREDITO' | 'FIADO';
export type TipoDesconto = 'VALOR' | 'PERCENTUAL';
export type StatusVenda = 'CONCLUIDA' | 'CANCELADA';

export interface CatalogoItem {
  id: number;
  tipo: TipoProduto;
  codigo: string | null;
  nome: string;
  categoria: string | null;
  unidade: string;
  tamanho: string | null;
  cor: string | null;
  valorVenda: number;
  /** Estoque (produto) ou kits possiveis; null = sem controle (servico). */
  disponivel: number | null;
}

export interface ClienteBusca {
  id: number;
  nome: string;
  documento: string | null;
  telefone: string | null;
}

export interface ItemVendaRequest {
  produtoId: number;
  quantidade: number;
  precoUnitario: number | null;
  descontoTipo: TipoDesconto | null;
  descontoValor: number | null;
}

export interface PagamentoRequest {
  forma: FormaPagamento;
  /** Em dinheiro, o valor ENTREGUE pelo cliente (o troco e calculado). */
  valor: number;
}

export interface VendaRequest {
  clienteId: number | null;
  itens: ItemVendaRequest[];
  descontoTipo: TipoDesconto | null;
  descontoValor: number | null;
  pagamentos: PagamentoRequest[];
  observacao: string | null;
}

export interface VendaItem {
  produtoId: number;
  tipo: TipoProduto;
  codigo: string | null;
  nome: string;
  unidade: string;
  quantidade: number;
  precoTabela: number;
  precoUnitario: number;
  desconto: number;
  total: number;
}

export interface VendaPagamento {
  forma: FormaPagamento;
  valor: number;
  aReceber: boolean;
}

export interface Venda {
  id: number;
  numero: number;
  status: StatusVenda;
  /** UTC, sem indicar o fuso. */
  criadoEm: string;
  clienteId: number | null;
  clienteNome: string | null;
  vendedorNome: string | null;
  subtotal: number;
  desconto: number;
  total: number;
  troco: number;
  observacao: string | null;
  itens: VendaItem[];
  pagamentos: VendaPagamento[];
  canceladaEm: string | null;
  canceladaPorNome: string | null;
  motivoCancelamento: string | null;
}

export interface VendaResumo {
  id: number;
  numero: number;
  status: StatusVenda;
  criadoEm: string;
  clienteNome: string | null;
  vendedorNome: string | null;
  total: number;
  formas: FormaPagamento[];
}
