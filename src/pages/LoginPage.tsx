import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ApiError, mensagemDeErro } from '../api/http';
import { useAuth } from '../auth/useAuth';
import { Campo } from '../components/Campo';
import { Alerta } from '../components/Feedback';

export function LoginPage() {
  const { sessao, entrar } = useAuth();
  const local = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Quem ja esta logado vai direto para onde queria ir (ou para o inicio).
  const destino = (local.state as { de?: string } | null)?.de ?? '/';
  if (sessao) {
    return <Navigate to={destino} replace />;
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
      // ao entrar, "sessao" passa a existir e o Navigate acima leva para o destino
    } catch (e) {
      setErro(
        e instanceof ApiError && e.status === 401 ? 'E-mail ou senha inválidos.' : mensagemDeErro(e),
      );
      setEnviando(false);
    }
  }

  return (
    <div className="login-pagina">
      <form className="login-cartao" onSubmit={enviar}>
        <div className="login-marca">Lydero</div>
        <h1>Entrar no sistema</h1>

        {erro && <Alerta tipo="erro">{erro}</Alerta>}

        <Campo rotulo="E-mail">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
        </Campo>
        <Campo rotulo="Senha">
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            required
          />
        </Campo>

        <button type="submit" className="btn btn-primario btn-bloco" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
