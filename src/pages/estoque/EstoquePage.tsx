import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { estoqueApi } from '../../api/endpoints';
import type { Produto, SituacaoEstoque, TipoMovimentacao, TipoProduto } from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import {
  formatarMoeda,
  formatarPercentual,
  formatarQuantidade,
  normalizarBusca,
} from '../../util/formatar';
import { MovimentacaoModal } from './MovimentacaoModal';
import { nomeDoTipo, SITUACOES, TIPOS } from './rotulos';

interface Movimento {
  produto: Produto;
  tipo: TipoMovimentacao;
}

export function EstoquePage() {
  const { pode } = useAuth();
  const lista = useApi(() => estoqueApi.produtos(), []);
  const resumo = useApi(() => estoqueApi.resumo(), []);

  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<'' | TipoProduto>('');
  const [situacao, setSituacao] = useState<'' | SituacaoEstoque>('');
  const [categoria, setCategoria] = useState('');
  const [inativos, setInativos] = useState(false);
  const [movimento, setMovimento] = useState<Movimento | null>(null);

  const podeCriar = pode('ESTOQUE', 'CRIAR');
  const podeEditar = pode('ESTOQUE', 'EDITAR');

  const categorias = useMemo(() => {
    const nomes = new Set<string>();
    for (const p of lista.dados ?? []) {
      if (p.categoria) {
        nomes.add(p.categoria);
      }
    }
    return [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [lista.dados]);

  const filtrados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return (lista.dados ?? []).filter((p) => {
      if (!inativos && !p.ativo) return false;
      if (tipo && p.tipo !== tipo) return false;
      if (situacao && p.situacao !== situacao) return false;
      if (categoria && p.categoria !== categoria) return false;
      if (!termo) return true;
      const texto = normalizarBusca(
        [p.nome, p.codigo, p.categoria, p.cor, p.tamanho].filter(Boolean).join(' '),
      );
      return texto.includes(termo);
    });
  }, [lista.dados, busca, tipo, situacao, categoria, inativos]);

  function recarregarTudo() {
    lista.recarregar();
    resumo.recarregar();
  }

  const r = resumo.dados;

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h1>Estoque</h1>
          <p className="suave">Produtos, serviços e kits.</p>
        </div>
        {podeCriar && (
          <Link className="btn btn-primario" to="/estoque/novo">
            Novo produto / serviço
          </Link>
        )}
      </div>

      <div className="indicadores">
        <div className="cartao indicador">
          <span className="suave">Total de itens</span>
          <strong>{r ? formatarQuantidade(r.totalItens) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Itens zerados</span>
          <strong>{r ? formatarQuantidade(r.itensZerados) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Estoque baixo</span>
          <strong>{r ? formatarQuantidade(r.estoqueBaixo) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Valor de custo do estoque</span>
          <strong>{r ? formatarMoeda(r.valorCustoEstoque) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Valor de venda do estoque</span>
          <strong>{r ? formatarMoeda(r.valorVendaEstoque) : '—'}</strong>
        </div>
      </div>

      <div className="cartao filtros">
        <input
          type="search"
          placeholder="Buscar por nome, código, categoria, cor ou tamanho"
          aria-label="Buscar"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as '' | TipoProduto)}>
          <option value="">Todos os tipos</option>
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.nome}
            </option>
          ))}
        </select>
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as '' | SituacaoEstoque)}
        >
          <option value="">Todas as situações</option>
          <option value="OK">Normal</option>
          <option value="BAIXO">Estoque baixo</option>
          <option value="ZERADO">Zerado</option>
          <option value="SEM_CONTROLE">Sem controle</option>
        </select>
        <select aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="linha-marca">
          <input
            type="checkbox"
            className="marca"
            checked={inativos}
            onChange={(e) => setInativos(e.target.checked)}
          />
          Mostrar inativos
        </label>
      </div>

      {lista.carregando && !lista.dados && <Carregando />}
      {lista.erro && <ErroCarregar mensagem={lista.erro} aoTentarNovamente={recarregarTudo} />}

      {lista.dados && (
        <div className="cartao cartao-tabela">
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Código</th>
                  <th scope="col">Nome</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Categoria</th>
                  <th scope="col" className="direita">Quantidade</th>
                  <th scope="col" className="direita">Mínima</th>
                  <th scope="col" className="direita">Custo</th>
                  <th scope="col" className="direita">Venda</th>
                  <th scope="col" className="direita">Margem</th>
                  <th scope="col">Situação</th>
                  <th scope="col">
                    <span className="so-leitor">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((p) => (
                  <tr key={p.id} className={p.ativo ? undefined : 'linha-inativa'}>
                    <td>{p.codigo ?? '—'}</td>
                    <td>
                      <Link to={`/estoque/${p.id}`}>{p.nome}</Link>
                      {(p.tamanho || p.cor) && (
                        <span className="suave"> · {[p.tamanho, p.cor].filter(Boolean).join(' · ')}</span>
                      )}
                      {!p.ativo && <span className="selo selo-off selo-espaco">Inativo</span>}
                    </td>
                    <td>{nomeDoTipo(p.tipo)}</td>
                    <td>{p.categoria ?? '—'}</td>
                    <td className="direita">
                      {p.quantidade == null ? '—' : `${formatarQuantidade(p.quantidade)} ${p.tipo === 'KIT' ? 'kit(s)' : p.unidade}`}
                    </td>
                    <td className="direita">
                      {p.tipo === 'PRODUTO' ? formatarQuantidade(p.quantidadeMinima) : '—'}
                    </td>
                    <td className="direita">{formatarMoeda(p.valorCusto)}</td>
                    <td className="direita">{formatarMoeda(p.valorVenda)}</td>
                    <td className="direita">{formatarPercentual(p.margem)}</td>
                    <td>
                      <span className={SITUACOES[p.situacao].classe}>{SITUACOES[p.situacao].nome}</span>
                    </td>
                    <td className="direita nowrap">
                      {podeEditar && p.ativo && p.tipo === 'PRODUTO' && (
                        <button
                          type="button"
                          className="btn btn-pequeno"
                          onClick={() => setMovimento({ produto: p, tipo: 'BAIXA_INTERNA' })}
                        >
                          Baixa
                        </button>
                      )}{' '}
                      <Link className="btn btn-pequeno" to={`/estoque/${p.id}`}>
                        {podeEditar ? 'Editar' : 'Ver'}
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtrados.length === 0 && (
                  <tr>
                    <td colSpan={11} className="suave centro">
                      {lista.dados.length === 0
                        ? 'Nenhum item cadastrado ainda.'
                        : 'Nenhum item encontrado com esses filtros.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {movimento && (
        <MovimentacaoModal
          produto={movimento.produto}
          tipoInicial={movimento.tipo}
          aoFechar={() => setMovimento(null)}
          aoConcluir={() => {
            setMovimento(null);
            recarregarTudo();
          }}
        />
      )}
    </section>
  );
}
