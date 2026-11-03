import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/endpoints';
import { ApiError, mensagemDeErro } from '../../api/http';
import type { TipoUsuario } from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Campo } from '../../components/Campo';
import { Alerta, Carregando, ErroCarregar } from '../../components/Feedback';
import { Modal } from '../../components/Modal';
import { useApi } from '../../hooks/useApi';
import { formatarDataHora } from '../../util/formatar';

export function UsuariosPage() {
  const { pode, sessao } = useAuth();
  const navegar = useNavigate();
  const { dados, erro, carregando, recarregar } = useApi(() => adminApi.usuarios(), []);
  const [criando, setCriando] = useState(false);

  const podeEditar = pode('ADMINISTRACAO', 'EDITAR');

  return (
    <section>
      <div className="cabecalho-pagina">
        <div>
          <h1>Usuários</h1>
          <p className="suave">Quem acessa o sistema e o que cada um pode fazer.</p>
        </div>
        {pode('ADMINISTRACAO', 'CRIAR') && (
          <button type="button" className="btn btn-primario" onClick={() => setCriando(true)}>
            Novo usuário
          </button>
        )}
      </div>

      {carregando && !dados && <Carregando />}
      {erro && <ErroCarregar mensagem={erro} aoTentarNovamente={recarregar} />}

      {dados && (
        <div className="cartao cartao-tabela">
          <div className="tabela-rolagem">
            <table className="tabela">
              <thead>
                <tr>
                  <th scope="col">Nome</th>
                  <th scope="col">E-mail</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Último acesso</th>
                  <th scope="col">
                    <span className="so-leitor">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {dados.map((usuario) => (
                  <tr key={usuario.id}>
                    <td>
                      <Link to={`/administracao/usuarios/${usuario.id}`}>{usuario.nome}</Link>
                      {usuario.id === sessao?.usuario.id && <span className="suave"> (você)</span>}
                    </td>
                    <td>{usuario.email}</td>
                    <td>
                      <span className={usuario.tipo === 'ADMIN' ? 'selo selo-info' : 'selo'}>
                        {usuario.tipo === 'ADMIN' ? 'Administrador' : 'Comum'}
                      </span>
                    </td>
                    <td>
                      <span className={usuario.ativo ? 'selo selo-ok' : 'selo selo-off'}>
                        {usuario.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>{formatarDataHora(usuario.ultimoAcesso)}</td>
                    <td className="direita">
                      <Link className="btn btn-pequeno" to={`/administracao/usuarios/${usuario.id}`}>
                        {podeEditar ? 'Editar e permissões' : 'Ver'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {criando && (
        <NovoUsuarioModal
          aoFechar={() => setCriando(false)}
          aoCriar={(id) => navegar(`/administracao/usuarios/${id}`)}
        />
      )}
    </section>
  );
}

function NovoUsuarioModal({
  aoFechar,
  aoCriar,
}: {
  aoFechar: () => void;
  aoCriar: (id: number) => void;
}) {
  const { ehAdmin } = useAuth();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [tipo, setTipo] = useState<TipoUsuario>('COMUM');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [camposErro, setCamposErro] = useState<Record<string, string>>({});

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setCamposErro({});
    setEnviando(true);
    try {
      const criado = await adminApi.criarUsuario({ nome, email: email.trim(), senha, tipo });
      aoCriar(criado.id); // abre a tela do usuario para marcar as permissoes
    } catch (e) {
      setErro(mensagemDeErro(e));
      if (e instanceof ApiError && e.campos) {
        setCamposErro(e.campos);
      }
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Novo usuário" aoFechar={aoFechar}>
      <form onSubmit={enviar}>
        {erro && <Alerta tipo="erro">{erro}</Alerta>}

        <Campo rotulo="Nome" erro={camposErro.nome}>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} autoFocus required />
        </Campo>
        <Campo rotulo="E-mail (será o login)" erro={camposErro.email}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={150}
            autoComplete="off"
            required
          />
        </Campo>
        <Campo rotulo="Senha inicial (mínimo de 8 caracteres)" erro={camposErro.senha}>
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
          />
        </Campo>
        {ehAdmin && (
          <Campo rotulo="Tipo" erro={camposErro.tipo}>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoUsuario)}>
              <option value="COMUM">Comum (usa as permissões marcadas)</option>
              <option value="ADMIN">Administrador (acesso total)</option>
            </select>
          </Campo>
        )}
        <p className="suave">Depois de criar, você marca as permissões do usuário.</p>

        <div className="acoes">
          <button type="button" className="btn" onClick={aoFechar} disabled={enviando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? 'Criando...' : 'Criar usuário'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
