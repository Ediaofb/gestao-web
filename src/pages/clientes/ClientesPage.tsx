import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { clientesApi } from '../../api/endpoints';
import { useAuth } from '../../auth/useAuth';
import { Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import {
  formatarAniversario,
  formatarDocumento,
  formatarQuantidade,
  mesDaData,
  normalizarBusca,
} from '../../util/formatar';

export function ClientesPage() {
  const { pode } = useAuth();
  const lista = useApi(() => clientesApi.listar(), []);
  const resumo = useApi(() => clientesApi.resumo(), []);

  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<'ATIVOS' | 'INATIVOS' | 'TODOS'>('ATIVOS');
  const [soAniversariantes, setSoAniversariantes] = useState(false);

  const podeEditar = pode('CLIENTES', 'EDITAR');
  const mesAtual = new Date().getMonth() + 1;

  const filtrados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    const termoDigitos = busca.replace(/\D/g, '');
    return (lista.dados ?? []).filter((c) => {
      if (situacao === 'ATIVOS' && !c.ativo) return false;
      if (situacao === 'INATIVOS' && c.ativo) return false;
      if (soAniversariantes && mesDaData(c.dataNascimento) !== mesAtual) return false;
      if (!termo) return true;
      const texto = normalizarBusca([c.nome, c.email, c.cidade, c.bairro].filter(Boolean).join(' '));
      if (texto.includes(termo)) return true;
      // busca por numero: CPF/CNPJ ou telefone, ignorando pontos, tracos e parenteses
      if (termoDigitos.length >= 3) {
        const numeros = [c.documento, c.telefone, c.telefone2].map((n) => (n ?? '').replace(/\D/g, ''));
        return numeros.some((n) => n.includes(termoDigitos));
      }
      return false;
    });
  }, [lista.dados, busca, situacao, soAniversariantes, mesAtual]);

  function recarregarTudo() {
    lista.recarregar();
    resumo.recarregar();
  }

  const r = resumo.dados;

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h1>Clientes</h1>
          <p className="suave">Cadastro de clientes e contatos.</p>
        </div>
        {pode('CLIENTES', 'CRIAR') && (
          <Link className="btn btn-primario" to="/clientes/novo">
            Novo cliente
          </Link>
        )}
      </div>

      <div className="indicadores">
        <div className="cartao indicador">
          <span className="suave">Clientes ativos</span>
          <strong>{r ? formatarQuantidade(r.totalAtivos) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Aniversariantes do mês</span>
          <strong>{r ? formatarQuantidade(r.aniversariantesMes) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Aniversariantes hoje</span>
          <strong>{r ? formatarQuantidade(r.aniversariantesHoje) : '—'}</strong>
        </div>
        <div className="cartao indicador">
          <span className="suave">Inativos</span>
          <strong>{r ? formatarQuantidade(r.totalInativos) : '—'}</strong>
        </div>
      </div>

      <div className="cartao filtros filtros-clientes">
        <input
          type="search"
          placeholder="Buscar por nome, CPF/CNPJ, telefone, e-mail ou cidade"
          aria-label="Buscar"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <select
          aria-label="Situação"
          value={situacao}
          onChange={(e) => setSituacao(e.target.value as 'ATIVOS' | 'INATIVOS' | 'TODOS')}
        >
          <option value="ATIVOS">Somente ativos</option>
          <option value="INATIVOS">Somente inativos</option>
          <option value="TODOS">Todos</option>
        </select>
        <label className="linha-marca">
          <input
            type="checkbox"
            className="marca"
            checked={soAniversariantes}
            onChange={(e) => setSoAniversariantes(e.target.checked)}
          />
          Aniversariantes do mês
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
                  <th scope="col">Nome</th>
                  <th scope="col">CPF / CNPJ</th>
                  <th scope="col">Telefone</th>
                  <th scope="col">E-mail</th>
                  <th scope="col">Cidade</th>
                  <th scope="col">Aniversário</th>
                  <th scope="col">
                    <span className="so-leitor">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id} className={c.ativo ? undefined : 'linha-inativa'}>
                    <td>
                      <Link to={`/clientes/${c.id}`}>{c.nome}</Link>
                      {c.tipoPessoa === 'JURIDICA' && <span className="selo selo-espaco">Empresa</span>}
                      {!c.ativo && <span className="selo selo-off selo-espaco">Inativo</span>}
                    </td>
                    <td>{formatarDocumento(c.documento)}</td>
                    <td>{c.telefone ?? '—'}</td>
                    <td>{c.email ?? '—'}</td>
                    <td>{c.cidade ? `${c.cidade}${c.uf ? ` / ${c.uf}` : ''}` : '—'}</td>
                    <td>{formatarAniversario(c.dataNascimento)}</td>
                    <td className="direita nowrap">
                      <Link className="btn btn-pequeno" to={`/clientes/${c.id}`}>
                        {podeEditar ? 'Editar' : 'Ver'}
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtrados.length === 0 && (
                  <tr>
                    <td colSpan={7} className="suave centro">
                      {lista.dados.length === 0
                        ? 'Nenhum cliente cadastrado ainda.'
                        : 'Nenhum cliente encontrado com esses filtros.'}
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
