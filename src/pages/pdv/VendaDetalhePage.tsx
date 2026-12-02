import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { pdvApi } from '../../api/endpoints';
import { mensagemDeErro } from '../../api/http';
import { useAuth } from '../../auth/useAuth';
import { Campo } from '../../components/Campo';
import { Alerta, Carregando, ErroCarregar } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { useApi } from '../../hooks/useApi';
import { formatarDataHora, formatarMoeda, formatarQuantidade } from '../../util/formatar';
import { PdvAbas } from './PdvAbas';
import { nomeDaForma, STATUS } from './rotulos';

export function VendaDetalhePage() {
  const { id: idDaRota } = useParams();
  const id = Number(idDaRota);
  const { pode } = useAuth();
  const { dados: venda, erro, carregando, recarregar } = useApi(() => pdvApi.venda(id), [id]);
  const [cancelando, setCancelando] = useState(false);

  if (carregando && !venda) return <Carregando />;
  if (erro || !venda) {
    return <ErroCarregar mensagem={erro ?? 'Venda não encontrada.'} aoTentarNovamente={recarregar} />;
  }

  const cancelada = venda.status === 'CANCELADA';

  return (
    <section>
      <PdvAbas />
      <p className="no-print">
        <Link to="/pdv/vendas">← Voltar às vendas</Link>
      </p>
      <div className="cabecalho-pagina">
        <div>
          <h1>Venda nº {venda.numero}</h1>
          <span className={STATUS[venda.status].classe}>{STATUS[venda.status].nome}</span>
        </div>
        <div className="acoes-linha no-print">
          <button type="button" className="btn" onClick={() => window.print()}>
            Imprimir
          </button>
          {pode('PDV', 'EXCLUIR') && !cancelada && (
            <button type="button" className="btn" onClick={() => setCancelando(true)}>
              Cancelar venda
            </button>
          )}
        </div>
      </div>

      {cancelada && (
        <Alerta tipo="erro">
          Venda cancelada em {formatarDataHora(venda.canceladaEm)}
          {venda.canceladaPorNome ? ` por ${venda.canceladaPorNome}` : ''}. Motivo: {venda.motivoCancelamento}. Os
          itens voltaram ao estoque.
        </Alerta>
      )}

      <div className="cartao">
        <div className="grade-campos">
          <p>
            <span className="suave">Data</span>
            <br />
            {formatarDataHora(venda.criadoEm)}
          </p>
          <p>
            <span className="suave">Cliente</span>
            <br />
            {venda.clienteId && pode('CLIENTES', 'VISUALIZAR') ? (
              <Link to={`/clientes/${venda.clienteId}`}>{venda.clienteNome}</Link>
            ) : (
              (venda.clienteNome ?? 'Consumidor')
            )}
          </p>
          <p>
            <span className="suave">Vendedor</span>
            <br />
            {venda.vendedorNome ?? '—'}
          </p>
        </div>
        {venda.observacao && (
          <p>
            <span className="suave">Observação</span>
            <br />
            {venda.observacao}
          </p>
        )}
      </div>

      <div className="cartao cartao-tabela">
        <div className="tabela-rolagem">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col" className="direita">Qtd.</th>
                <th scope="col" className="direita">Preço</th>
                <th scope="col" className="direita">Desconto</th>
                <th scope="col" className="direita">Total</th>
              </tr>
            </thead>
            <tbody>
              {venda.itens.map((i, indice) => (
                <tr key={indice}>
                  <td>
                    {i.nome}
                    {i.precoUnitario !== i.precoTabela && (
                      <span className="suave"> (preço de tabela {formatarMoeda(i.precoTabela)})</span>
                    )}
                  </td>
                  <td className="direita nowrap">
                    {formatarQuantidade(i.quantidade)} {i.unidade}
                  </td>
                  <td className="direita nowrap">{formatarMoeda(i.precoUnitario)}</td>
                  <td className="direita nowrap">{i.desconto > 0 ? formatarMoeda(i.desconto) : '—'}</td>
                  <td className="direita nowrap">{formatarMoeda(i.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="venda-totais">
        <div className="cartao">
          <h2>Pagamento</h2>
          {venda.pagamentos.map((p, indice) => (
            <div className="resumo-linha" key={indice}>
              <span>
                {nomeDaForma(p.forma)}
                {p.aReceber && <span className="selo selo-aviso selo-espaco">A receber</span>}
              </span>
              <span>{formatarMoeda(p.valor)}</span>
            </div>
          ))}
          {venda.pagamentos.length === 0 && <p className="suave">Sem pagamento (venda sem valor).</p>}
          {venda.troco > 0 && (
            <div className="resumo-linha">
              <span>Troco devolvido</span>
              <span>{formatarMoeda(venda.troco)}</span>
            </div>
          )}
        </div>
        <div className="cartao">
          <h2>Totais</h2>
          <div className="resumo-linha">
            <span>Subtotal</span>
            <span>{formatarMoeda(venda.subtotal)}</span>
          </div>
          <div className="resumo-linha">
            <span>Desconto da venda</span>
            <span>{venda.desconto > 0 ? `− ${formatarMoeda(venda.desconto)}` : '—'}</span>
          </div>
          <div className="resumo-linha resumo-total">
            <span>Total</span>
            <span className="total-grande">{formatarMoeda(venda.total)}</span>
          </div>
        </div>
      </div>

      {cancelando && (
        <CancelarModal
          numero={venda.numero}
          id={venda.id}
          aoFechar={() => setCancelando(false)}
          aoConcluir={() => {
            setCancelando(false);
            recarregar();
          }}
        />
      )}
    </section>
  );
}

function CancelarModal({
  id,
  numero,
  aoFechar,
  aoConcluir,
}: {
  id: number;
  numero: number;
  aoFechar: () => void;
  aoConcluir: () => void;
}) {
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await pdvApi.cancelar(id, motivo.trim());
      aoConcluir();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={`Cancelar venda nº ${numero}`} aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}
        <p className="suave">Os itens voltam ao estoque. Esta ação não pode ser desfeita.</p>
        <Campo rotulo="Motivo do cancelamento">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={3} maxLength={255} required autoFocus />
        </Campo>
        <div className="acoes">
          <button type="button" className="btn" onClick={aoFechar} disabled={enviando}>
            Voltar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? 'Cancelando...' : 'Cancelar venda'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
