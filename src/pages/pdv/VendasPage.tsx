import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { pdvApi } from '../../api/endpoints';
import type { StatusVenda } from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import {
  diasAtrasISO,
  formatarDataHora,
  formatarMoeda,
  formatarQuantidade,
  hojeISO,
  inicioDoMesISO,
  normalizarBusca,
} from '../../util/formatar';
import { PdvAbas } from './PdvAbas';
import { nomeDaForma, STATUS } from './rotulos';

export function VendasPage() {
  const { pode } = useAuth();
  const [de, setDe] = useState(diasAtrasISO(6));
  const [ate, setAte] = useState(hojeISO());
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState<'' | StatusVenda>('');

  const periodoValido = de !== '' && ate !== '' && de <= ate;
  const { dados, erro, carregando, recarregar } = useApi(
    () => (periodoValido ? pdvApi.vendas(de, ate) : Promise.resolve([])),
    [de, ate, periodoValido],
  );

  const filtradas = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    const numero = busca.trim().replace(/^#|^n[ºo.]?\s*/i, '');
    return (dados ?? []).filter((v) => {
      if (status && v.status !== status) return false;
      if (!termo) return true;
      if (/^\d+$/.test(numero) && String(v.numero) === numero) return true;
      return normalizarBusca([v.clienteNome, v.vendedorNome].filter(Boolean).join(' ')).includes(termo);
    });
  }, [dados, busca, status]);

  // os cartoes consideram o periodo inteiro (so vendas concluidas contam como faturamento)
  const concluidas = (dados ?? []).filter((v) => v.status === 'CONCLUIDA');
  const faturamento = concluidas.reduce((soma, v) => soma + Math.round(v.total * 100), 0) / 100;
  const ticket = concluidas.length > 0 ? faturamento / concluidas.length : 0;
  const canceladas = (dados ?? []).length - concluidas.length;

  function periodo(deISO: string, ateISO: string) {
    setDe(deISO);
    setAte(ateISO);
  }

  return (
    <section>
      <PdvAbas />
      <div className="cabecalho-pagina">
        <div>
          <h1>Vendas</h1>
          <p className="suave">Histórico de vendas do PDV.</p>
        </div>
        {pode('PDV', 'CRIAR') && (
          <Link className="btn btn-primario" to="/pdv">
            Nova venda
          </Link>
        )}
      </div>

      <div className="indicadores">
        <div className="cartao indicador">
          <span className="suave">Vendas concluídas</span>
          <strong>{formatarQuantidade(concluidas.length)}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Faturamento</span>
          <strong>{formatarMoeda(faturamento)}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Ticket médio</span>
          <strong>{formatarMoeda(ticket)}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Canceladas</span>
          <strong>{formatarQuantidade(canceladas)}</strong>
        </div>
      </div>

      <div className="cartao">
        <div className="acoes-linha">
          <button type="button" className="btn btn-pequeno" onClick={() => periodo(hojeISO(), hojeISO())}>
            Hoje
          </button>
          <button type="button" className="btn btn-pequeno" onClick={() => periodo(diasAtrasISO(6), hojeISO())}>
            7 dias
          </button>
          <button type="button" className="btn btn-pequeno" onClick={() => periodo(diasAtrasISO(29), hojeISO())}>
            30 dias
          </button>
          <button type="button" className="btn btn-pequeno" onClick={() => periodo(inicioDoMesISO(), hojeISO())}>
            Este mês
          </button>
        </div>
        <div className="grade-campos filtros-vendas">
          <label className="campo">
            <span className="campo-rotulo">De</span>
            <input type="date" value={de} onChange={(e) => setDe(e.target.value)} />
          </label>
          <label className="campo">
            <span className="campo-rotulo">Até</span>
            <input type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
          </label>
          <label className="campo">
            <span className="campo-rotulo">Situação</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as '' | StatusVenda)}>
              <option value="">Todas</option>
              <option value="CONCLUIDA">Concluídas</option>
              <option value="CANCELADA">Canceladas</option>
            </select>
          </label>
          <label className="campo">
            <span className="campo-rotulo">Buscar</span>
            <input
              type="search"
              placeholder="Nº da venda, cliente ou vendedor"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </label>
        </div>
        {!periodoValido && <p className="campo-erro">Informe um período válido (a data inicial não pode ser depois da final).</p>}
      </div>

      {carregando && !dados && <Carregando />}
      {erro && <ErroCarregar mensagem={erro} aoTentarNovamente={recarregar} />}

      {dados && (
        <div className="cartao cartao-tabela">
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Nº</th>
                  <th scope="col">Data</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Vendedor</th>
                  <th scope="col">Pagamento</th>
                  <th scope="col" className="direita">Total</th>
                  <th scope="col">Situação</th>
                  <th scope="col">
                    <span className="so-leitor">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((v) => (
                  <tr key={v.id} className={v.status === 'CANCELADA' ? 'linha-inativa' : undefined}>
                    <td>
                      <Link to={`/pdv/vendas/${v.id}`}>{v.numero}</Link>
                    </td>
                    <td>{formatarDataHora(v.criadoEm)}</td>
                    <td>{v.clienteNome ?? 'Consumidor'}</td>
                    <td>{v.vendedorNome ?? '—'}</td>
                    <td>{v.formas.map(nomeDaForma).join(', ') || '—'}</td>
                    <td className="direita nowrap">{formatarMoeda(v.total)}</td>
                    <td>
                      <span className={STATUS[v.status].classe}>{STATUS[v.status].nome}</span>
                    </td>
                    <td className="direita">
                      <Link className="btn btn-pequeno" to={`/pdv/vendas/${v.id}`}>
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtradas.length === 0 && (
                  <tr>
                    <td colSpan={8} className="suave centro">
                      {dados.length === 0 ? 'Nenhuma venda neste período.' : 'Nenhuma venda encontrada com esses filtros.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
