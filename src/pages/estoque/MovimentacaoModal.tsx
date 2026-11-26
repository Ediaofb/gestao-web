import { useState, type FormEvent } from 'react';
import { estoqueApi } from '../../api/endpoints';
import { ApiError, mensagemDeErro } from '../../api/http';
import type { Produto, TipoMovimentacao } from '../../api/types';
import { Campo } from '../../components/Campo';
import { Alerta } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { formatarQuantidade, lerNumero } from '../../util/formatar';
import { MOTIVOS } from './rotulos';

/** Janela de baixa interna / entrada de estoque de um produto. */
export function MovimentacaoModal({
  produto,
  tipoInicial,
  aoFechar,
  aoConcluir,
}: {
  produto: Produto;
  tipoInicial: TipoMovimentacao;
  aoFechar: () => void;
  aoConcluir: (atualizado: Produto) => void;
}) {
  const [tipo, setTipo] = useState<TipoMovimentacao>(tipoInicial);
  const [quantidade, setQuantidade] = useState('');
  const [motivo, setMotivo] = useState(MOTIVOS[tipoInicial][0].valor);
  const [observacao, setObservacao] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [camposErro, setCamposErro] = useState<Record<string, string>>({});

  function trocarTipo(novo: TipoMovimentacao) {
    setTipo(novo);
    setMotivo(MOTIVOS[novo][0].valor);
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setCamposErro({});
    const qtd = lerNumero(quantidade);
    if (qtd === null || qtd <= 0) {
      setCamposErro({ quantidade: 'Informe uma quantidade maior que zero' });
      return;
    }
    setEnviando(true);
    try {
      const atualizado = await estoqueApi.movimentar(produto.id, {
        tipo,
        quantidade: qtd,
        motivo,
        observacao: observacao.trim() || null,
      });
      aoConcluir(atualizado);
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e instanceof ApiError && e.campos) {
        setCamposErro(e.campos);
      }
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={tipo === 'BAIXA_INTERNA' ? 'Baixa interna' : 'Entrada de estoque'} aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}

        <p>
          <strong>{produto.nome}</strong>
          <br />
          <span className="suave">
            Estoque atual: {formatarQuantidade(produto.quantidade)} {produto.unidade}
          </span>
        </p>

        <Campo rotulo="Movimentação">
          <select value={tipo} onChange={(e) => trocarTipo(e.target.value as TipoMovimentacao)}>
            <option value="BAIXA_INTERNA">Baixa interna (tira do estoque)</option>
            <option value="ENTRADA">Entrada (soma ao estoque)</option>
          </select>
        </Campo>
        <Campo rotulo={`Quantidade (${produto.unidade})`} erro={camposErro.quantidade}>
          <input
            inputMode="decimal"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            autoFocus
            required
          />
        </Campo>
        <Campo rotulo="Motivo" erro={camposErro.motivo}>
          <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            {MOTIVOS[tipo].map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Observação (opcional)" erro={camposErro.observacao}>
          <input value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={255} />
        </Campo>

        <div className="acoes">
          <button type="button" className="btn" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? 'Salvando...' : 'Confirmar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
