import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { estoqueApi } from '../../api/endpoints';
import { ApiError, mensagemDeErro } from '../../api/http';
import type {
  Produto,
  ProdutoRequest,
  TipoMovimentacao,
  TipoProduto,
} from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Campo } from '../../components/Campo';
import { Alerta, Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import {
  arredondar2,
  formatarDataHora,
  formatarMoeda,
  formatarQuantidade,
  lerNumero,
  margemPeloPreco,
  numeroParaCampo,
  vendaPelaMargem,
} from '../../util/formatar';
import { MovimentacaoModal } from './MovimentacaoModal';
import { entraNoEstoque, nomeDoMotivo, nomeDoMovimento, SITUACOES, TIPOS, UNIDADES } from './rotulos';

/**
 * Tela de cadastro/edicao. Rotas: /estoque/novo (sem id) e /estoque/:id.
 * Esta parte so carrega os dados; o formulario em si fica em <Formulario>, que
 * parte dos dados ja carregados.
 */
export function ProdutoFormPage() {
  const { id: idDaRota } = useParams();
  const id = idDaRota ? Number(idDaRota) : null;

  const { dados, erro, carregando, recarregar } = useApi(
    () => Promise.all([id === null ? Promise.resolve(null) : estoqueApi.produto(id), estoqueApi.produtos()]),
    [id],
  );

  if (carregando && !dados) {
    return <Carregando />;
  }
  if (erro || !dados) {
    return <ErroCarregar mensagem={erro ?? 'Não foi possível carregar.'} aoTentarNovamente={recarregar} />;
  }
  const [produto, catalogo] = dados;
  return <Formulario key={produto?.id ?? 'novo'} produto={produto} catalogo={catalogo} recarregar={recarregar} />;
}

interface LinhaKit {
  itemId: string;
  quantidade: string;
}

function Formulario({
  produto,
  catalogo,
  recarregar,
}: {
  produto: Produto | null;
  catalogo: Produto[];
  recarregar: () => void;
}) {
  const { pode } = useAuth();
  const navegar = useNavigate();
  const editando = produto !== null;

  const somenteLeitura = editando ? !pode('ESTOQUE', 'EDITAR') : !pode('ESTOQUE', 'CRIAR');

  const [tipo, setTipo] = useState<TipoProduto>(produto?.tipo ?? 'PRODUTO');
  const [codigo, setCodigo] = useState(produto?.codigo ?? '');
  const [nome, setNome] = useState(produto?.nome ?? '');
  const [categoria, setCategoria] = useState(produto?.categoria ?? '');
  const [unidade, setUnidade] = useState(produto?.unidade ?? 'UN');
  const [tamanho, setTamanho] = useState(produto?.tamanho ?? '');
  const [cor, setCor] = useState(produto?.cor ?? '');
  const [observacoes, setObservacoes] = useState(produto?.observacoes ?? '');
  const [custoTxt, setCustoTxt] = useState(numeroParaCampo(produto?.valorCusto ?? null));
  const [quantidadeInicial, setQuantidadeInicial] = useState('');
  const [minimaTxt, setMinimaTxt] = useState(numeroParaCampo(produto?.quantidadeMinima ?? null));
  const [itens, setItens] = useState<LinhaKit[]>(
    (produto?.itens ?? []).map((i) => ({ itemId: String(i.itemId), quantidade: numeroParaCampo(i.quantidade) })),
  );

  // Preco: o usuario digita a VENDA ou a MARGEM; o outro campo e calculado na hora.
  const [ultimo, setUltimo] = useState<'VENDA' | 'MARGEM'>('VENDA');
  const [vendaTxt, setVendaTxt] = useState(numeroParaCampo(produto?.valorVenda ?? null));
  const [margemTxt, setMargemTxt] = useState('');

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [camposErro, setCamposErro] = useState<Record<string, string>>({});
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [movimento, setMovimento] = useState<TipoMovimentacao | null>(null);

  const porId = useMemo(() => new Map(catalogo.map((p) => [p.id, p])), [catalogo]);
  const categorias = useMemo(
    () => [...new Set(catalogo.map((p) => p.categoria).filter((c): c is string => !!c))].sort(),
    [catalogo],
  );
  const opcoesKit = catalogo.filter(
    (p) => p.tipo !== 'KIT' && (p.ativo || itens.some((l) => l.itemId === String(p.id))),
  );

  // Custo do kit = soma dos itens (calculado). Nos demais tipos e o campo digitado.
  const custoKit = itens.reduce((soma, linha) => {
    const item = porId.get(Number(linha.itemId));
    const qtd = lerNumero(linha.quantidade);
    return item && qtd ? soma + item.valorCusto * qtd : soma;
  }, 0);
  const custo = tipo === 'KIT' ? arredondar2(custoKit) : lerNumero(custoTxt) ?? 0;

  const vendaNum = ultimo === 'VENDA' ? lerNumero(vendaTxt) : null;
  const margemNum = ultimo === 'MARGEM' ? lerNumero(margemTxt) : null;
  const vendaMostrada =
    ultimo === 'VENDA' ? vendaTxt : margemNum === null ? '' : numeroParaCampo(vendaPelaMargem(custo, margemNum));
  const margemMostrada =
    ultimo === 'MARGEM'
      ? margemTxt
      : vendaNum === null
        ? ''
        : numeroParaCampo(margemPeloPreco(custo, vendaNum));

  function mudarVenda(texto: string) {
    setUltimo('VENDA');
    setVendaTxt(texto);
  }
  function mudarMargem(texto: string) {
    setUltimo('MARGEM');
    setMargemTxt(texto);
  }

  function atualizarLinha(indice: number, mudanca: Partial<LinhaKit>) {
    setItens((atual) => atual.map((l, i) => (i === indice ? { ...l, ...mudanca } : l)));
  }

  function montarPedido(): ProdutoRequest | string {
    if (tipo !== 'KIT' && custoTxt.trim() && lerNumero(custoTxt) === null) {
      return 'Valor de custo inválido.';
    }
    if (ultimo === 'VENDA' ? vendaNum === null : margemNum === null) {
      return 'Informe o valor de venda ou a margem.';
    }
    const minima = lerNumero(minimaTxt);
    if (tipo === 'PRODUTO' && minimaTxt.trim() && minima === null) {
      return 'Quantidade mínima inválida.';
    }
    const inicial = lerNumero(quantidadeInicial);
    if (tipo === 'PRODUTO' && !editando && quantidadeInicial.trim() && inicial === null) {
      return 'Quantidade inválida.';
    }
    const itensKit = [];
    if (tipo === 'KIT') {
      for (const linha of itens) {
        const qtd = lerNumero(linha.quantidade);
        if (!linha.itemId || qtd === null || qtd <= 0) {
          return 'Preencha o item e a quantidade de cada linha do kit (ou remova a linha).';
        }
        itensKit.push({ itemId: Number(linha.itemId), quantidade: qtd });
      }
      if (itensKit.length === 0) {
        return 'Um kit precisa ter pelo menos um item.';
      }
    }
    return {
      tipo,
      codigo: codigo.trim() || null,
      nome: nome.trim(),
      categoria: categoria.trim() || null,
      unidade,
      valorCusto: tipo === 'KIT' ? null : lerNumero(custoTxt) ?? 0,
      valorVenda: ultimo === 'VENDA' ? vendaNum : null,
      margem: ultimo === 'MARGEM' ? margemNum : null,
      quantidade: tipo === 'PRODUTO' && !editando ? inicial ?? 0 : null,
      quantidadeMinima: tipo === 'PRODUTO' ? minima ?? 0 : null,
      tamanho: tamanho.trim() || null,
      cor: cor.trim() || null,
      observacoes: observacoes.trim() || null,
      itens: itensKit,
    };
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setCamposErro({});
    setSucesso(null);
    const pedido = montarPedido();
    if (typeof pedido === 'string') {
      setErro(pedido);
      return;
    }
    setSalvando(true);
    try {
      if (produto) {
        await estoqueApi.atualizar(produto.id, pedido);
        setSucesso('Alterações salvas.');
        recarregar();
      } else {
        await estoqueApi.criar(pedido);
        navegar('/estoque');
        return;
      }
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e instanceof ApiError && e.campos) {
        setCamposErro(e.campos);
      }
    }
    setSalvando(false);
  }

  async function inativar() {
    if (!produto || !window.confirm(`Inativar "${produto.nome}"? Ele deixa de aparecer nas listas, mas o histórico é mantido.`)) {
      return;
    }
    setErro(null);
    setSucesso(null);
    try {
      await estoqueApi.inativar(produto.id);
      navegar('/estoque');
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  async function reativar() {
    if (!produto) return;
    setErro(null);
    try {
      await estoqueApi.reativar(produto.id);
      setSucesso('Item reativado.');
      recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  const mostrarEstoque = tipo === 'PRODUTO';

  return (
    <section>
      <p>
        <Link to="/estoque">← Voltar ao estoque</Link>
      </p>
      <div className="cabecalho-pagina">
        <div>
          <h1>{editando ? produto.nome : 'Novo produto / serviço'}</h1>
          {produto && !produto.ativo && <span className="selo selo-off">Inativo</span>}
        </div>
        {produto && (
          <div className="acoes-linha">
            {pode('ESTOQUE', 'EDITAR') && !produto.ativo && (
              <button type="button" className="btn" onClick={reativar}>
                Reativar
              </button>
            )}
            {pode('ESTOQUE', 'EXCLUIR') && produto.ativo && (
              <button type="button" className="btn" onClick={inativar}>
                Inativar
              </button>
            )}
          </div>
        )}
      </div>

      {erro && <Alerta tipo="erro">{erro}</Alerta>}
      {sucesso && <Alerta tipo="sucesso">{sucesso}</Alerta>}
      {somenteLeitura && <Alerta tipo="info">Você só pode visualizar este item.</Alerta>}

      <form onSubmit={salvar}>
        <fieldset className="grupo" disabled={somenteLeitura || salvando}>
          <div className="cartao">
            <div className="grade-campos">
              <Campo rotulo="Tipo" erro={camposErro.tipo}>
                <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoProduto)} disabled={editando}>
                  {TIPOS.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Código (opcional)" erro={camposErro.codigo}>
                <input value={codigo} onChange={(e) => setCodigo(e.target.value)} maxLength={50} />
              </Campo>
              <Campo rotulo="Nome" erro={camposErro.nome}>
                <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={150} required autoFocus={!editando} />
              </Campo>
              <Campo rotulo="Categoria" erro={camposErro.categoria}>
                <input
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  maxLength={80}
                  list="lista-categorias"
                />
                <datalist id="lista-categorias">
                  {categorias.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Campo>
              <Campo rotulo="Unidade de medida" erro={camposErro.unidade}>
                <select value={unidade} onChange={(e) => setUnidade(e.target.value)}>
                  {UNIDADES.map((u) => (
                    <option key={u.valor} value={u.valor}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="Tamanho (opcional)" erro={camposErro.tamanho}>
                <input value={tamanho} onChange={(e) => setTamanho(e.target.value)} maxLength={30} />
              </Campo>
              <Campo rotulo="Cor (opcional)" erro={camposErro.cor}>
                <input value={cor} onChange={(e) => setCor(e.target.value)} maxLength={30} />
              </Campo>
            </div>
            <Campo rotulo="Observações" erro={camposErro.observacoes}>
              <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={1000} rows={3} />
            </Campo>
          </div>

          <div className="cartao">
            <h2>Preço</h2>
            <div className="grade-campos">
              <Campo rotulo={tipo === 'KIT' ? 'Valor de custo (soma dos itens)' : 'Valor de custo (R$)'} erro={camposErro.valorCusto}>
                {tipo === 'KIT' ? (
                  <input value={formatarMoeda(custo)} readOnly />
                ) : (
                  <input inputMode="decimal" value={custoTxt} onChange={(e) => setCustoTxt(e.target.value)} placeholder="0,00" />
                )}
              </Campo>
              <Campo rotulo="Valor de venda (R$)" erro={camposErro.valorVenda}>
                <input inputMode="decimal" value={vendaMostrada} onChange={(e) => mudarVenda(e.target.value)} placeholder="0,00" />
              </Campo>
              <Campo rotulo="Margem sobre o custo (%)" erro={camposErro.margem}>
                <input inputMode="decimal" value={margemMostrada} onChange={(e) => mudarMargem(e.target.value)} placeholder="0" />
              </Campo>
            </div>
            <p className="suave">
              Informe o valor de venda <em>ou</em> a margem: o outro campo é calculado. Margem = (venda − custo) ÷ custo.
            </p>
          </div>

          {mostrarEstoque && (
            <div className="cartao">
              <h2>Estoque</h2>
              <div className="grade-campos">
                {editando ? (
                  <Campo rotulo={`Quantidade atual (${unidade})`}>
                    <input value={formatarQuantidade(produto.quantidade)} readOnly />
                  </Campo>
                ) : (
                  <Campo rotulo={`Quantidade inicial (${unidade})`} erro={camposErro.quantidade}>
                    <input inputMode="decimal" value={quantidadeInicial} onChange={(e) => setQuantidadeInicial(e.target.value)} placeholder="0" />
                  </Campo>
                )}
                <Campo rotulo={`Quantidade mínima (${unidade})`} erro={camposErro.quantidadeMinima}>
                  <input inputMode="decimal" value={minimaTxt} onChange={(e) => setMinimaTxt(e.target.value)} placeholder="0" />
                </Campo>
              </div>
              {editando && (
                <>
                  <p className="suave">
                    A quantidade só muda por movimentação (assim fica registrado quem mexeu e por quê).
                  </p>
                  {pode('ESTOQUE', 'EDITAR') && produto.ativo && (
                    <div className="acoes-linha">
                      <button type="button" className="btn" onClick={() => setMovimento('BAIXA_INTERNA')}>
                        Baixa interna
                      </button>
                      <button type="button" className="btn" onClick={() => setMovimento('ENTRADA')}>
                        Entrada
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {tipo === 'KIT' && (
            <div className="cartao">
              <h2>Itens do kit</h2>
              {editando && (
                <p className="suave">
                  Kits que dá para montar com o estoque atual: <strong>{formatarQuantidade(produto.quantidade)}</strong>
                </p>
              )}
              {itens.map((linha, indice) => {
                const item = porId.get(Number(linha.itemId));
                return (
                  <div className="linha-kit" key={indice}>
                    <select
                      aria-label="Item"
                      value={linha.itemId}
                      onChange={(e) => atualizarLinha(indice, { itemId: e.target.value })}
                    >
                      <option value="">Escolha um item...</option>
                      {opcoesKit.map((o) => (
                        <option
                          key={o.id}
                          value={o.id}
                          disabled={itens.some((l, i) => i !== indice && l.itemId === String(o.id))}
                        >
                          {o.nome}
                          {o.tipo === 'SERVICO' ? ' (serviço)' : ` — estoque: ${formatarQuantidade(o.quantidade)} ${o.unidade}`}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Quantidade"
                      inputMode="decimal"
                      placeholder={`Qtd${item ? ` (${item.unidade})` : ''}`}
                      value={linha.quantidade}
                      onChange={(e) => atualizarLinha(indice, { quantidade: e.target.value })}
                    />
                    <button
                      type="button"
                      className="btn btn-pequeno"
                      onClick={() => setItens((atual) => atual.filter((_, i) => i !== indice))}
                    >
                      Remover
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                className="btn btn-pequeno"
                onClick={() => setItens((atual) => [...atual, { itemId: '', quantidade: '1' }])}
              >
                + Adicionar item
              </button>
              {camposErro.itens && <p className="campo-erro">{camposErro.itens}</p>}
            </div>
          )}

          {!somenteLeitura && (
            <div className="acoes">
              <Link className="btn" to="/estoque">
                Cancelar
              </Link>
              <button type="submit" className="btn btn-primario" disabled={salvando}>
                {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar'}
              </button>
            </div>
          )}
        </fieldset>
      </form>

      {produto && tipo === 'PRODUTO' && (
        <>
          <p>
            <span className={SITUACOES[produto.situacao].classe}>{SITUACOES[produto.situacao].nome}</span>
          </p>
          <Historico produtoId={produto.id} versao={produto.quantidade ?? 0} />
        </>
      )}

      {produto && movimento && (
        <MovimentacaoModal
          produto={produto}
          tipoInicial={movimento}
          aoFechar={() => setMovimento(null)}
          aoConcluir={() => {
            setMovimento(null);
            setSucesso('Movimentação registrada.');
            recarregar();
          }}
        />
      )}
    </section>
  );
}

function Historico({ produtoId, versao }: { produtoId: number; versao: number }) {
  const { dados, erro, carregando, recarregar } = useApi(() => estoqueApi.movimentacoes(produtoId), [produtoId, versao]);

  return (
    <div className="cartao cartao-tabela">
      <h2 className="titulo-cartao">Histórico de movimentações</h2>
      {carregando && !dados && <Carregando />}
      {erro && <ErroCarregar mensagem={erro} aoTentarNovamente={recarregar} />}
      {dados && (
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Data</th>
                <th scope="col">Movimentação</th>
                <th scope="col" className="direita">Quantidade</th>
                <th scope="col" className="direita">Saldo</th>
                <th scope="col">Motivo</th>
                <th scope="col">Usuário</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((m) => (
                <tr key={m.id}>
                  <td>{formatarDataHora(m.criadoEm)}</td>
                  <td>{nomeDoMovimento(m.tipo)}</td>
                  <td className="direita">
                    {entraNoEstoque(m.tipo) ? '+' : '−'}
                    {formatarQuantidade(m.quantidade)}
                  </td>
                  <td className="direita">
                    {formatarQuantidade(m.quantidadeAnterior)} → {formatarQuantidade(m.quantidadePosterior)}
                  </td>
                  <td>
                    {nomeDoMotivo(m.motivo)}
                    {m.observacao && <span className="suave"> · {m.observacao}</span>}
                  </td>
                  <td>{m.usuarioNome ?? '—'}</td>
                </tr>
              ))}
              {dados.length === 0 && (
                <tr>
                  <td colSpan={6} className="suave centro">
                    Nenhuma movimentação ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

