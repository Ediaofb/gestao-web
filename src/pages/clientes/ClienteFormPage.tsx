import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { clientesApi } from '../../api/endpoints';
import { ApiError, mensagemDeErro } from '../../api/http';
import type { Cliente, ClienteRequest, TipoPessoa } from '../../api/types';
import { useAuth } from '../../auth/useAuth';
import { Campo } from '../../components/Campo';
import { Alerta, Carregando, ErroCarregar } from '../../components/Feedback';
import { useApi } from '../../hooks/useApi';
import { formatarDocumento, linkMapa, linkWhatsApp } from '../../util/formatar';

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

/** Rotas: /clientes/novo (sem id) e /clientes/:id. Esta parte so carrega; o formulario fica em <Formulario>. */
export function ClienteFormPage() {
  const { id: idDaRota } = useParams();
  const id = idDaRota ? Number(idDaRota) : null;
  const { dados, erro, carregando, recarregar } = useApi(
    () => (id === null ? Promise.resolve(null) : clientesApi.buscar(id)),
    [id],
  );

  if (carregando && dados === null && !erro) {
    return <Carregando />;
  }
  if (erro) {
    return <ErroCarregar mensagem={erro} aoTentarNovamente={recarregar} />;
  }
  return <Formulario key={dados?.id ?? 'novo'} cliente={dados} recarregar={recarregar} />;
}

function Formulario({ cliente, recarregar }: { cliente: Cliente | null; recarregar: () => void }) {
  const { pode } = useAuth();
  const navegar = useNavigate();
  const editando = cliente !== null;
  const somenteLeitura = editando ? !pode('CLIENTES', 'EDITAR') : !pode('CLIENTES', 'CRIAR');

  const [tipoPessoa, setTipoPessoa] = useState<TipoPessoa>(cliente?.tipoPessoa ?? 'FISICA');
  const [nome, setNome] = useState(cliente?.nome ?? '');
  const [documento, setDocumento] = useState(cliente ? formatarDocumento(cliente.documento).replace('—', '') : '');
  const [dataNascimento, setDataNascimento] = useState(cliente?.dataNascimento ?? '');
  const [telefone, setTelefone] = useState(cliente?.telefone ?? '');
  const [telefone2, setTelefone2] = useState(cliente?.telefone2 ?? '');
  const [email, setEmail] = useState(cliente?.email ?? '');
  const [cep, setCep] = useState(cliente?.cep ?? '');
  const [logradouro, setLogradouro] = useState(cliente?.logradouro ?? '');
  const [numero, setNumero] = useState(cliente?.numero ?? '');
  const [complemento, setComplemento] = useState(cliente?.complemento ?? '');
  const [bairro, setBairro] = useState(cliente?.bairro ?? '');
  const [cidade, setCidade] = useState(cliente?.cidade ?? '');
  const [uf, setUf] = useState(cliente?.uf ?? '');
  const [localizacaoUrl, setLocalizacaoUrl] = useState(cliente?.localizacaoUrl ?? '');
  const [instagram, setInstagram] = useState(cliente?.instagram ?? '');
  const [facebook, setFacebook] = useState(cliente?.facebook ?? '');
  const [outrasRedes, setOutrasRedes] = useState(cliente?.outrasRedes ?? '');
  const [observacoes, setObservacoes] = useState(cliente?.observacoes ?? '');

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [camposErro, setCamposErro] = useState<Record<string, string>>({});
  const [sucesso, setSucesso] = useState<string | null>(null);

  const vazioParaNulo = (t: string) => t.trim() || null;
  const juridica = tipoPessoa === 'JURIDICA';

  function montarPedido(): ClienteRequest {
    return {
      tipoPessoa,
      nome: nome.trim(),
      documento: vazioParaNulo(documento),
      dataNascimento: dataNascimento || null,
      telefone: vazioParaNulo(telefone),
      telefone2: vazioParaNulo(telefone2),
      email: vazioParaNulo(email),
      cep: vazioParaNulo(cep),
      logradouro: vazioParaNulo(logradouro),
      numero: vazioParaNulo(numero),
      complemento: vazioParaNulo(complemento),
      bairro: vazioParaNulo(bairro),
      cidade: vazioParaNulo(cidade),
      uf: vazioParaNulo(uf),
      localizacaoUrl: vazioParaNulo(localizacaoUrl),
      instagram: vazioParaNulo(instagram),
      facebook: vazioParaNulo(facebook),
      outrasRedes: vazioParaNulo(outrasRedes),
      observacoes: vazioParaNulo(observacoes),
    };
  }

  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setCamposErro({});
    setSucesso(null);
    setSalvando(true);
    try {
      if (cliente) {
        await clientesApi.atualizar(cliente.id, montarPedido());
        setSucesso('Alterações salvas.');
        recarregar();
      } else {
        await clientesApi.criar(montarPedido());
        navegar('/clientes');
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
    if (!cliente || !window.confirm(`Inativar "${cliente.nome}"? O histórico é mantido.`)) {
      return;
    }
    setErro(null);
    try {
      await clientesApi.inativar(cliente.id);
      navegar('/clientes');
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  async function reativar() {
    if (!cliente) return;
    setErro(null);
    try {
      await clientesApi.reativar(cliente.id);
      setSucesso('Cliente reativado.');
      recarregar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }

  const mapa = linkMapa({
    localizacaoUrl: vazioParaNulo(localizacaoUrl),
    logradouro: vazioParaNulo(logradouro),
    numero: vazioParaNulo(numero),
    bairro: vazioParaNulo(bairro),
    cidade: vazioParaNulo(cidade),
    uf: vazioParaNulo(uf),
  });
  const whatsapp = linkWhatsApp(telefone);

  return (
    <section>
      <p>
        <Link to="/clientes">← Voltar aos clientes</Link>
      </p>
      <div className="cabecalho-pagina">
        <div>
          <h1>{cliente ? cliente.nome : 'Novo cliente'}</h1>
          {cliente && !cliente.ativo && <span className="selo selo-off">Inativo</span>}
        </div>
        {cliente && (
          <div className="acoes-linha">
            {pode('CLIENTES', 'EDITAR') && !cliente.ativo && (
              <button type="button" className="btn" onClick={reativar}>
                Reativar
              </button>
            )}
            {pode('CLIENTES', 'EXCLUIR') && cliente.ativo && (
              <button type="button" className="btn" onClick={inativar}>
                Inativar
              </button>
            )}
          </div>
        )}
      </div>

      {erro && <Alerta tipo="erro">{erro}</Alerta>}
      {sucesso && <Alerta tipo="sucesso">{sucesso}</Alerta>}
      {somenteLeitura && <Alerta tipo="info">Você só pode visualizar este cliente.</Alerta>}

      <form onSubmit={salvar}>
        <fieldset className="grupo" disabled={somenteLeitura || salvando}>
          <div className="cartao">
            <h2>Dados</h2>
            <div className="grade-campos">
              <Campo rotulo="Tipo de pessoa" erro={camposErro.tipoPessoa}>
                <select value={tipoPessoa} onChange={(e) => setTipoPessoa(e.target.value as TipoPessoa)}>
                  <option value="FISICA">Pessoa física</option>
                  <option value="JURIDICA">Pessoa jurídica</option>
                </select>
              </Campo>
              <Campo rotulo={juridica ? 'Razão social / nome fantasia' : 'Nome'} erro={camposErro.nome}>
                <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={150} required autoFocus={!editando} />
              </Campo>
              <Campo rotulo={juridica ? 'CNPJ (opcional)' : 'CPF (opcional)'} erro={camposErro.documento}>
                <input
                  inputMode="numeric"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                  maxLength={18}
                  placeholder={juridica ? '00.000.000/0000-00' : '000.000.000-00'}
                />
              </Campo>
              <Campo rotulo={juridica ? 'Data de fundação' : 'Data de nascimento'} erro={camposErro.dataNascimento}>
                <input type="date" value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} />
              </Campo>
            </div>
          </div>

          <div className="cartao">
            <h2>Contato</h2>
            <div className="grade-campos">
              <Campo rotulo="Telefone / WhatsApp" erro={camposErro.telefone}>
                <input type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} maxLength={30} placeholder="(00) 00000-0000" />
              </Campo>
              <Campo rotulo="Telefone 2" erro={camposErro.telefone2}>
                <input type="tel" value={telefone2} onChange={(e) => setTelefone2(e.target.value)} maxLength={30} />
              </Campo>
              <Campo rotulo="E-mail" erro={camposErro.email}>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={150} />
              </Campo>
            </div>
            {whatsapp && (
              <p>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                  Abrir conversa no WhatsApp
                </a>
              </p>
            )}
          </div>

          <div className="cartao">
            <h2>Endereço e localização</h2>
            <div className="grade-campos">
              <Campo rotulo="CEP" erro={camposErro.cep}>
                <input value={cep} onChange={(e) => setCep(e.target.value)} maxLength={9} placeholder="00000-000" />
              </Campo>
              <Campo rotulo="Rua / avenida" erro={camposErro.logradouro}>
                <input value={logradouro} onChange={(e) => setLogradouro(e.target.value)} maxLength={150} />
              </Campo>
              <Campo rotulo="Número" erro={camposErro.numero}>
                <input value={numero} onChange={(e) => setNumero(e.target.value)} maxLength={20} />
              </Campo>
              <Campo rotulo="Complemento" erro={camposErro.complemento}>
                <input value={complemento} onChange={(e) => setComplemento(e.target.value)} maxLength={80} />
              </Campo>
              <Campo rotulo="Bairro" erro={camposErro.bairro}>
                <input value={bairro} onChange={(e) => setBairro(e.target.value)} maxLength={80} />
              </Campo>
              <Campo rotulo="Cidade" erro={camposErro.cidade}>
                <input value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={80} />
              </Campo>
              <Campo rotulo="UF" erro={camposErro.uf}>
                <select value={uf} onChange={(e) => setUf(e.target.value)}>
                  <option value="">—</option>
                  {UFS.map((sigla) => (
                    <option key={sigla} value={sigla}>
                      {sigla}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
            <Campo rotulo="Link da localização no Google Maps (opcional)" erro={camposErro.localizacaoUrl}>
              <input
                type="url"
                value={localizacaoUrl}
                onChange={(e) => setLocalizacaoUrl(e.target.value)}
                maxLength={500}
                placeholder="https://maps.app.goo.gl/..."
              />
            </Campo>
            {mapa && (
              <p>
                <a href={mapa} target="_blank" rel="noopener noreferrer">
                  Ver no mapa
                </a>
              </p>
            )}
          </div>

          <div className="cartao">
            <h2>Redes sociais</h2>
            <div className="grade-campos">
              <Campo rotulo="Instagram" erro={camposErro.instagram}>
                <input value={instagram} onChange={(e) => setInstagram(e.target.value)} maxLength={100} placeholder="@usuario" />
              </Campo>
              <Campo rotulo="Facebook" erro={camposErro.facebook}>
                <input value={facebook} onChange={(e) => setFacebook(e.target.value)} maxLength={150} />
              </Campo>
              <Campo rotulo="Outras (site, TikTok, LinkedIn...)" erro={camposErro.outrasRedes}>
                <input value={outrasRedes} onChange={(e) => setOutrasRedes(e.target.value)} maxLength={255} />
              </Campo>
            </div>
          </div>

          <div className="cartao">
            <Campo rotulo="Observações" erro={camposErro.observacoes}>
              <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={1000} rows={3} />
            </Campo>
          </div>

          {!somenteLeitura && (
            <div className="acoes">
              <Link className="btn" to="/clientes">
                Cancelar
              </Link>
              <button type="submit" className="btn btn-primario" disabled={salvando}>
                {salvando ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar'}
              </button>
            </div>
          )}
        </fieldset>
      </form>

      {editando && (
        <div className="cartao">
          <h2>Perfil, comportamento e saúde</h2>
          <p className="suave">
            Faturamento, ticket, frequência, última compra, produtos comprados e a situação do cliente
            (saudável, em risco ou perdido) aparecerão aqui quando o PDV e o Financeiro estiverem registrando
            as vendas.
          </p>
        </div>
      )}
    </section>
  );
}
