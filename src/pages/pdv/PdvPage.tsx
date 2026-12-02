import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { pdvApi } from '../../api/endpoints';
import { mensagemDeErro } from '../../api/http';
import type { CatalogoItem, FormaPagamento, TipoDesconto, Venda } from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Alerta, Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import {
  formatarDocumento,
  formatarMoeda,
  formatarQuantidade,
  lerNumero,
  normalizarBusca,
  numeroParaCampo,
} from '../../util/formatar';
import {
  calcularLinha,
  calcularVenda,
  emReais,
  situacaoDoPagamento,
  type LinhaCalculada,
} from '../../util/venda';
import { PdvAbas } from './PdvAbas';
import { FORMAS } from './rotulos';

interface Linha {
  chave: number;
  item: CatalogoItem;
  quantidade: string;
  preco: string;
  descontoTipo: TipoDesconto;
  desconto: string;
}

interface Pagamento {
  chave: number;
  forma: FormaPagamento;
  valor: string;
}

const MAX_RESULTADOS = 8;

export function PdvPage() {
  const { pode } = useAuth();
  const catalogo = useApi(() => pdvApi.catalogo(), []);
  const clientes = useApi(() => pdvApi.clientes(), []);

  const proximaChave = useRef(1);
  const campoBusca = useRef<HTMLInputElement | null>(null);

  const [busca, setBusca] = useState('');
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [buscaCliente, setBuscaCliente] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [descontoTipo, setDescontoTipo] = useState<TipoDesconto>('VALOR');
  const [descontoTxt, setDescontoTxt] = useState('');
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [concluida, setConcluida] = useState<Venda | null>(null);

  const podeAlterarPreco = pode('PDV', 'EDITAR');

  // ------------------------------------------------------------ busca de itens
  const resultados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    if (!termo) return [];
    return (catalogo.dados ?? [])
      .filter((i) =>
        normalizarBusca([i.nome, i.codigo, i.categoria, i.cor, i.tamanho].filter(Boolean).join(' ')).includes(termo),
      )
      .slice(0, MAX_RESULTADOS);
  }, [catalogo.dados, busca]);

  function adicionar(item: CatalogoItem) {
    setErro(null);
    setLinhas((atual) => {
      const existente = atual.find((l) => l.item.id === item.id);
      if (existente) {
        return atual.map((l) =>
          l === existente ? { ...l, quantidade: numeroParaCampo((lerNumero(l.quantidade) ?? 0) + 1) } : l,
        );
      }
      return [
        ...atual,
        {
          chave: proximaChave.current++,
          item,
          quantidade: '1',
          preco: numeroParaCampo(item.valorVenda),
          descontoTipo: 'VALOR',
          desconto: '',
        },
      ];
    });
    setBusca('');
    campoBusca.current?.focus();
  }

  /** Enter na busca: codigo exato (leitor de codigo de barras) ou o primeiro resultado. */
  function aoBuscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const termo = normalizarBusca(busca.trim());
    if (!termo) return;
    const exato = (catalogo.dados ?? []).find((i) => i.codigo && normalizarBusca(i.codigo) === termo);
    const escolhido = exato ?? resultados[0];
    if (escolhido) adicionar(escolhido);
  }

  function mudarLinha(chave: number, mudanca: Partial<Linha>) {
    setLinhas((atual) => atual.map((l) => (l.chave === chave ? { ...l, ...mudanca } : l)));
  }

  // ------------------------------------------------------------ calculos
  const calculadas: LinhaCalculada[] = linhas.map((l) =>
    calcularLinha({
      quantidade: lerNumero(l.quantidade),
      preco: lerNumero(l.preco),
      descontoTipo: l.descontoTipo,
      desconto: l.desconto.trim() ? lerNumero(l.desconto) : 0,
    }),
  );
  const resumo = calcularVenda(
    calculadas,
    descontoTipo,
    descontoTxt.trim() ? lerNumero(descontoTxt) : 0,
  );
  const situacao = situacaoDoPagamento(
    resumo.totalCentavos,
    pagamentos.map((p) => ({ forma: p.forma, valor: p.valor.trim() ? lerNumero(p.valor) : null })),
    clienteId !== '',
  );

  // estoque pedido por item (somando linhas repetidas) contra o disponivel
  const pedidoPorItem = new Map<number, number>();
  for (const l of linhas) {
    pedidoPorItem.set(l.item.id, (pedidoPorItem.get(l.item.id) ?? 0) + (lerNumero(l.quantidade) ?? 0));
  }
  const semEstoque = linhas.filter((l) => {
    const disp = l.item.disponivel;
    return disp !== null && (pedidoPorItem.get(l.item.id) ?? 0) > disp;
  });

  const linhaComErro = calculadas.find((c) => c.erro);
  const bloqueio =
    linhas.length === 0
      ? 'Adicione itens à venda'
      : (linhaComErro?.erro ?? resumo.erroDesconto ?? (semEstoque.length > 0 ? 'Há item acima do estoque disponível' : null) ??
        situacao.problema);

  // ------------------------------------------------------------ pagamentos
  function adicionarPagamento(forma: FormaPagamento) {
    const restante = situacao.faltaCentavos > 0 ? emReais(situacao.faltaCentavos) : null;
    setPagamentos((atual) => [
      ...atual,
      { chave: proximaChave.current++, forma, valor: restante === null ? '' : numeroParaCampo(restante) },
    ]);
  }

  // ------------------------------------------------------------ clientes
  const clientesFiltrados = useMemo(() => {
    const termo = normalizarBusca(buscaCliente.trim());
    const digitos = buscaCliente.replace(/\D/g, '');
    const todos = clientes.dados ?? [];
    const filtrados = termo
      ? todos.filter(
          (c) =>
            normalizarBusca(c.nome).includes(termo) ||
            (digitos.length >= 3 &&
              [c.documento, c.telefone].some((n) => (n ?? '').replace(/\D/g, '').includes(digitos))),
        )
      : todos;
    const lista = filtrados.slice(0, 50);
    // mantem o cliente escolhido visivel mesmo que a busca mude
    const escolhido = todos.find((c) => String(c.id) === clienteId);
    return escolhido && !lista.includes(escolhido) ? [escolhido, ...lista] : lista;
  }, [clientes.dados, buscaCliente, clienteId]);

  // ------------------------------------------------------------ finalizar
  async function finalizar() {
    if (bloqueio) return;
    setErro(null);
    setEnviando(true);
    try {
      const venda = await pdvApi.vender({
        clienteId: clienteId ? Number(clienteId) : null,
        itens: linhas.map((l) => ({
          produtoId: l.item.id,
          quantidade: lerNumero(l.quantidade) ?? 0,
          precoUnitario: lerNumero(l.preco),
          descontoTipo: l.desconto.trim() ? l.descontoTipo : null,
          descontoValor: l.desconto.trim() ? lerNumero(l.desconto) : null,
        })),
        descontoTipo: descontoTxt.trim() ? descontoTipo : null,
        descontoValor: descontoTxt.trim() ? lerNumero(descontoTxt) : null,
        pagamentos: pagamentos.map((p) => ({ forma: p.forma, valor: lerNumero(p.valor) ?? 0 })),
        observacao: observacao.trim() || null,
      });
      setConcluida(venda);
      novaVenda(false);
      catalogo.recarregar(); // o estoque mudou
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
    setEnviando(false);
  }

  function novaVenda(limparConclusao = true) {
    setLinhas([]);
    setBusca('');
    setBuscaCliente('');
    setClienteId('');
    setDescontoTipo('VALOR');
    setDescontoTxt('');
    setPagamentos([]);
    setObservacao('');
    setErro(null);
    if (limparConclusao) setConcluida(null);
  }

  if (!pode('PDV', 'CRIAR')) {
    return (
      <section>
        <PdvAbas />
        <Alerta tipo="info">Você não tem permissão para realizar vendas.</Alerta>
      </section>
    );
  }
  if (catalogo.carregando && !catalogo.dados) return <Carregando />;
  if (catalogo.erro) return <ErroCarregar mensagem={catalogo.erro} aoTentarNovamente={catalogo.recarregar} />;

  if (concluida) {
    return (
      <section>
        <PdvAbas />
        <div className="cartao venda-concluida">
          <h1>Venda nº {concluida.numero} concluída</h1>
          <p className="total-grande">{formatarMoeda(concluida.total)}</p>
          {concluida.troco > 0 && (
            <p className="troco">
              Troco: <strong>{formatarMoeda(concluida.troco)}</strong>
            </p>
          )}
          {concluida.pagamentos.some((p) => p.aReceber) && (
            <Alerta tipo="info">Parte desta venda ficou como “a receber” (fiado).</Alerta>
          )}
          <div className="acoes-linha centralizado">
            <Link className="btn" to={`/pdv/vendas/${concluida.id}`}>
              Ver venda / imprimir
            </Link>
            <button type="button" className="btn btn-primario" autoFocus onClick={() => novaVenda()}>
              Nova venda
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section>
      <PdvAbas />
      <div className="pdv-grade">
        {/* ------------------------------ itens ------------------------------ */}
        <div>
          <div className="cartao">
            <form onSubmit={aoBuscar} className="pdv-busca">
              <input
                ref={campoBusca}
                type="search"
                placeholder="Buscar produto ou serviço (nome, código, cor, tamanho) e pressionar Enter"
                aria-label="Buscar item"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                autoFocus
              />
            </form>
            {busca.trim() && (
              <ul className="resultados">
                {resultados.map((i) => {
                  const zerado = i.disponivel !== null && i.disponivel <= 0;
                  return (
                    <li key={i.id}>
                      <button type="button" className="resultado" onClick={() => adicionar(i)}>
                        <span>
                          <strong>{i.nome}</strong>
                          {(i.tamanho || i.cor) && (
                            <span className="suave"> · {[i.tamanho, i.cor].filter(Boolean).join(' · ')}</span>
                          )}
                          {i.tipo === 'KIT' && <span className="selo selo-espaco">Kit</span>}
                          {i.tipo === 'SERVICO' && <span className="selo selo-espaco">Serviço</span>}
                          <br />
                          <span className={zerado ? 'campo-erro' : 'suave'}>
                            {i.disponivel === null
                              ? 'Sem controle de estoque'
                              : `Disponível: ${formatarQuantidade(i.disponivel)} ${i.tipo === 'KIT' ? 'kit(s)' : i.unidade}`}
                            {i.codigo ? ` · cód. ${i.codigo}` : ''}
                          </span>
                        </span>
                        <strong>{formatarMoeda(i.valorVenda)}</strong>
                      </button>
                    </li>
                  );
                })}
                {resultados.length === 0 && <li className="suave resultado-vazio">Nenhum item encontrado.</li>}
              </ul>
            )}
          </div>

          <div className="cartao cartao-tabela">
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Qtd.</th>
                    <th scope="col">Preço (R$)</th>
                    <th scope="col">Desconto</th>
                    <th scope="col" className="direita">Total</th>
                    <th scope="col">
                      <span className="so-leitor">Remover</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l, i) => {
                    const c = calculadas[i];
                    const acima = semEstoque.includes(l);
                    return (
                      <tr key={l.chave}>
                        <td>
                          <strong>{l.item.nome}</strong>
                          {(l.item.tamanho || l.item.cor) && (
                            <span className="suave"> · {[l.item.tamanho, l.item.cor].filter(Boolean).join(' · ')}</span>
                          )}
                          {acima && (
                            <div className="campo-erro">
                              Disponível: {formatarQuantidade(l.item.disponivel)}
                            </div>
                          )}
                          {c.erro && <div className="campo-erro">{c.erro}</div>}
                        </td>
                        <td>
                          <input
                            className="campo-curto"
                            inputMode="decimal"
                            aria-label={`Quantidade de ${l.item.nome}`}
                            value={l.quantidade}
                            onChange={(e) => mudarLinha(l.chave, { quantidade: e.target.value })}
                          />
                          <span className="suave"> {l.item.unidade}</span>
                        </td>
                        <td>
                          <input
                            className="campo-curto"
                            inputMode="decimal"
                            aria-label={`Preço de ${l.item.nome}`}
                            value={l.preco}
                            readOnly={!podeAlterarPreco}
                            title={podeAlterarPreco ? undefined : 'Você não tem permissão para alterar o preço'}
                            onChange={(e) => mudarLinha(l.chave, { preco: e.target.value })}
                          />
                        </td>
                        <td className="nowrap">
                          <input
                            className="campo-curto"
                            inputMode="decimal"
                            aria-label={`Desconto de ${l.item.nome}`}
                            value={l.desconto}
                            placeholder="0"
                            onChange={(e) => mudarLinha(l.chave, { desconto: e.target.value })}
                          />
                          <select
                            className="campo-mini"
                            aria-label="Tipo de desconto"
                            value={l.descontoTipo}
                            onChange={(e) => mudarLinha(l.chave, { descontoTipo: e.target.value as TipoDesconto })}
                          >
                            <option value="VALOR">R$</option>
                            <option value="PERCENTUAL">%</option>
                          </select>
                        </td>
                        <td className="direita nowrap">{formatarMoeda(emReais(c.totalCentavos))}</td>
                        <td className="direita">
                          <button
                            type="button"
                            className="btn btn-pequeno"
                            onClick={() => setLinhas((atual) => atual.filter((x) => x.chave !== l.chave))}
                          >
                            Remover
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {linhas.length === 0 && (
                    <tr>
                      <td colSpan={6} className="suave centro">
                        Carrinho vazio. Busque um item acima.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ------------------------------ fechamento ------------------------------ */}
        <div>
          <div className="cartao">
            <h2>Cliente</h2>
            <input
              type="search"
              placeholder="Buscar cliente por nome, CPF/CNPJ ou telefone"
              aria-label="Buscar cliente"
              value={buscaCliente}
              onChange={(e) => setBuscaCliente(e.target.value)}
            />
            <select aria-label="Cliente" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              <option value="">Consumidor (sem cadastro)</option>
              {clientesFiltrados.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                  {c.documento ? ` — ${formatarDocumento(c.documento)}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="cartao">
            <h2>Resumo</h2>
            <div className="resumo-linha">
              <span>Subtotal</span>
              <span>{formatarMoeda(emReais(resumo.subtotalCentavos))}</span>
            </div>
            <div className="resumo-linha">
              <span>Desconto da venda</span>
              <span className="nowrap">
                <input
                  className="campo-curto"
                  inputMode="decimal"
                  aria-label="Desconto da venda"
                  value={descontoTxt}
                  placeholder="0"
                  onChange={(e) => setDescontoTxt(e.target.value)}
                />
                <select
                  className="campo-mini"
                  aria-label="Tipo do desconto da venda"
                  value={descontoTipo}
                  onChange={(e) => setDescontoTipo(e.target.value as TipoDesconto)}
                >
                  <option value="VALOR">R$</option>
                  <option value="PERCENTUAL">%</option>
                </select>
              </span>
            </div>
            {resumo.erroDesconto && <p className="campo-erro">{resumo.erroDesconto}</p>}
            <div className="resumo-linha resumo-total">
              <span>Total</span>
              <span className="total-grande">{formatarMoeda(emReais(resumo.totalCentavos))}</span>
            </div>
          </div>

          <div className="cartao">
            <h2>Pagamento</h2>
            <div className="acoes-linha">
              {FORMAS.map((f) => (
                <button key={f.valor} type="button" className="btn btn-pequeno" onClick={() => adicionarPagamento(f.valor)}>
                  + {f.nome.replace(' (a receber)', '')}
                </button>
              ))}
            </div>
            {pagamentos.map((p) => (
              <div className="pagamento-linha" key={p.chave}>
                <select
                  aria-label="Forma de pagamento"
                  value={p.forma}
                  onChange={(e) =>
                    setPagamentos((atual) =>
                      atual.map((x) => (x.chave === p.chave ? { ...x, forma: e.target.value as FormaPagamento } : x)),
                    )
                  }
                >
                  {FORMAS.map((f) => (
                    <option key={f.valor} value={f.valor}>
                      {f.nome}
                    </option>
                  ))}
                </select>
                <input
                  inputMode="decimal"
                  aria-label={p.forma === 'DINHEIRO' ? 'Valor entregue' : 'Valor'}
                  placeholder={p.forma === 'DINHEIRO' ? 'Valor entregue' : 'Valor'}
                  value={p.valor}
                  onChange={(e) =>
                    setPagamentos((atual) => atual.map((x) => (x.chave === p.chave ? { ...x, valor: e.target.value } : x)))
                  }
                />
                <button
                  type="button"
                  className="btn btn-pequeno"
                  onClick={() => setPagamentos((atual) => atual.filter((x) => x.chave !== p.chave))}
                >
                  Remover
                </button>
              </div>
            ))}
            <div className="resumo-linha">
              <span>Pago</span>
              <span>{formatarMoeda(emReais(situacao.pagoCentavos))}</span>
            </div>
            {situacao.faltaCentavos > 0 && linhas.length > 0 && (
              <div className="resumo-linha">
                <span>Falta</span>
                <strong className="campo-erro">{formatarMoeda(emReais(situacao.faltaCentavos))}</strong>
              </div>
            )}
            {situacao.trocoCentavos > 0 && (
              <div className="resumo-linha">
                <span>Troco</span>
                <strong>{formatarMoeda(emReais(situacao.trocoCentavos))}</strong>
              </div>
            )}
          </div>

          <div className="cartao">
            <input
              aria-label="Observação"
              placeholder="Observação (opcional)"
              maxLength={255}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
            {erro && <Alerta tipo="erro">{erro}</Alerta>}
            {bloqueio && linhas.length > 0 && <p className="suave">{bloqueio}</p>}
            <div className="acoes">
              <button type="button" className="btn" onClick={() => novaVenda()} disabled={enviando || linhas.length === 0}>
                Limpar
              </button>
              <button type="button" className="btn btn-primario" onClick={finalizar} disabled={enviando || bloqueio !== null}>
                {enviando ? 'Finalizando...' : 'Finalizar venda'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
