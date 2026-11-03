import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi } from '../../api/endpoints';
import { ApiError, mensagemDeErro } from '../../api/http';
import type { Permissao, TipoUsuario, UsuarioDetalhe } from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Campo } from '../../components/Campo';
import { Alerta, Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import { formatarDataHora } from '../../util/formatar';
import { GradePermissoes } from './GradePermissoes';

interface Mensagem {
  tipo: 'sucesso' | 'erro';
  texto: string;
}

export function UsuarioDetalhePage() {
  const { id: idDaRota } = useParams();
  const id = Number(idDaRota);
  const { pode, ehAdmin, sessao } = useAuth();

  const { dados, erro, carregando, recarregar } = useApi(
    () => Promise.all([adminApi.usuario(id), adminApi.modulos()]),
    [id],
  );
  // Versao mais nova do usuario, devolvida pela API depois de cada gravacao.
  const [atualizado, setAtualizado] = useState<UsuarioDetalhe | null>(null);

  if (carregando && !dados) {
    return <Carregando />;
  }
  if (erro || !dados) {
    return <ErroCarregar mensagem={erro ?? 'Não foi possível carregar o usuário.'} aoTentarNovamente={recarregar} />;
  }

  const [carregado, modulos] = dados;
  const detalhe = atualizado && atualizado.id === carregado.id ? atualizado : carregado;
  const nomes: Record<string, string> = {};
  for (const modulo of modulos) {
    nomes[modulo.codigo] = modulo.nome;
  }

  const ehEle = detalhe.id === sessao?.usuario.id;
  // Quem nao e administrador nao mexe em administradores (o backend tambem recusa).
  const somenteLeitura = !pode('ADMINISTRACAO', 'EDITAR') || (!ehAdmin && detalhe.tipo === 'ADMIN');

  return (
    <section>
      <p>
        <Link to="/administracao/usuarios">← Usuários</Link>
      </p>
      <div className="cabecalho-pagina">
        <div>
          <h1>{detalhe.nome}</h1>
          <p className="suave">
            {detalhe.email} · Último acesso: {formatarDataHora(detalhe.ultimoAcesso)}
          </p>
        </div>
        <span className={detalhe.ativo ? 'selo selo-ok' : 'selo selo-off'}>
          {detalhe.ativo ? 'Ativo' : 'Inativo'}
        </span>
      </div>

      {somenteLeitura && (
        <Alerta tipo="info">
          Você pode apenas visualizar este usuário.
          {!ehAdmin && detalhe.tipo === 'ADMIN' && ' Somente administradores alteram administradores.'}
        </Alerta>
      )}

      <DadosCard
        detalhe={detalhe}
        somenteLeitura={somenteLeitura}
        ehEle={ehEle}
        souAdmin={ehAdmin}
        aoSalvar={setAtualizado}
      />
      <PermissoesCard
        key={detalhe.tipo}
        detalhe={detalhe}
        nomes={nomes}
        desabilitado={somenteLeitura || (ehEle && !ehAdmin)}
        aoSalvar={setAtualizado}
      />
      {!somenteLeitura && <SenhaCard detalhe={detalhe} />}
    </section>
  );
}

function DadosCard({
  detalhe,
  somenteLeitura,
  ehEle,
  souAdmin,
  aoSalvar,
}: {
  detalhe: UsuarioDetalhe;
  somenteLeitura: boolean;
  ehEle: boolean;
  souAdmin: boolean;
  aoSalvar: (detalhe: UsuarioDetalhe) => void;
}) {
  const [nome, setNome] = useState(detalhe.nome);
  const [email, setEmail] = useState(detalhe.email);
  const [tipo, setTipo] = useState<TipoUsuario>(detalhe.tipo);
  const [ativo, setAtivo] = useState(detalhe.ativo);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [camposErro, setCamposErro] = useState<Record<string, string>>({});

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensagem(null);
    setCamposErro({});
    setSalvando(true);
    try {
      const novo = await adminApi.atualizarUsuario(detalhe.id, { nome, email: email.trim(), tipo, ativo });
      aoSalvar(novo);
      setMensagem({ tipo: 'sucesso', texto: 'Dados salvos.' });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: mensagemDeErro(e) });
      if (e instanceof ApiError && e.campos) {
        setCamposErro(e.campos);
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="cartao" onSubmit={salvar}>
      <h2>Dados do usuário</h2>
      {mensagem && <Alerta tipo={mensagem.tipo}>{mensagem.texto}</Alerta>}

      <div className="grade-campos">
        <Campo rotulo="Nome" erro={camposErro.nome}>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={120}
            disabled={somenteLeitura}
            required
          />
        </Campo>
        <Campo rotulo="E-mail (login)" erro={camposErro.email}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={150}
            disabled={somenteLeitura}
            required
          />
        </Campo>
        <Campo rotulo="Tipo" erro={camposErro.tipo}>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoUsuario)}
            disabled={somenteLeitura || ehEle || !souAdmin}
          >
            <option value="COMUM">Comum (usa as permissões marcadas)</option>
            <option value="ADMIN">Administrador (acesso total)</option>
          </select>
        </Campo>
      </div>

      <label className="linha-marca">
        <input
          type="checkbox"
          className="marca"
          checked={ativo}
          onChange={(e) => setAtivo(e.target.checked)}
          disabled={somenteLeitura || ehEle}
        />
        <span>Usuário ativo (desmarque para impedir o acesso)</span>
      </label>
      {ehEle && <p className="suave">Você não pode desativar nem rebaixar a si mesmo.</p>}

      {!somenteLeitura && (
        <div className="acoes">
          <button type="submit" className="btn btn-primario" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar dados'}
          </button>
        </div>
      )}
    </form>
  );
}

function PermissoesCard({
  detalhe,
  nomes,
  desabilitado,
  aoSalvar,
}: {
  detalhe: UsuarioDetalhe;
  nomes: Record<string, string>;
  desabilitado: boolean;
  aoSalvar: (detalhe: UsuarioDetalhe) => void;
}) {
  const alvoAdmin = detalhe.tipo === 'ADMIN';
  const [linhas, setLinhas] = useState<Permissao[]>(detalhe.permissoes);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  async function salvar() {
    setMensagem(null);
    setSalvando(true);
    try {
      const novo = await adminApi.salvarPermissoes(detalhe.id, linhas);
      setLinhas(novo.permissoes);
      aoSalvar(novo);
      setMensagem({
        tipo: 'sucesso',
        texto: 'Permissões salvas. Elas valem no próximo login do usuário.',
      });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: mensagemDeErro(e) });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="cartao">
      <h2>Permissões por módulo</h2>
      <p className="suave">
        Marque o que o usuário pode fazer em cada módulo. Sem “Visualizar”, o módulo nem aparece no menu.
      </p>

      {alvoAdmin && (
        <Alerta tipo="info">Administradores têm acesso total a todos os módulos; não há o que marcar.</Alerta>
      )}
      {mensagem && <Alerta tipo={mensagem.tipo}>{mensagem.texto}</Alerta>}

      <GradePermissoes
        linhas={linhas}
        nomes={nomes}
        desabilitado={desabilitado || alvoAdmin}
        aoMudar={setLinhas}
      />

      {!desabilitado && !alvoAdmin && (
        <div className="acoes">
          <button type="button" className="btn btn-primario" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar permissões'}
          </button>
        </div>
      )}
    </div>
  );
}

function SenhaCard({ detalhe }: { detalhe: UsuarioDetalhe }) {
  const [senha, setSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  async function redefinir(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensagem(null);
    setSalvando(true);
    try {
      await adminApi.redefinirSenha(detalhe.id, senha);
      setSenha('');
      setMensagem({ tipo: 'sucesso', texto: 'Senha redefinida.' });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: mensagemDeErro(e) });
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="cartao" onSubmit={redefinir}>
      <h2>Redefinir senha</h2>
      {mensagem && <Alerta tipo={mensagem.tipo}>{mensagem.texto}</Alerta>}
      <Campo rotulo="Nova senha (mínimo de 8 caracteres)">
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
      <div className="acoes">
        <button type="submit" className="btn" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Redefinir senha'}
        </button>
      </div>
    </form>
  );
}
