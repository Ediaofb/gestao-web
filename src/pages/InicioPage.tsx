import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { MODULOS_MENU } from '../modules';

const INDICADORES = [
  'Entradas do dia',
  'Saídas do dia',
  'Caixa (saldo atual)',
  'Lucro líquido',
];

/** Pagina inicial: o Dashboard, ou o primeiro modulo liberado se o usuario nao ve o Dashboard. */
export function InicioPage() {
  const { sessao, pode } = useAuth();

  if (pode('DASHBOARD', 'VISUALIZAR')) {
    return (
      <section>
        <div className="cabecalho-pagina">
          <div>
            <h1>Dashboard</h1>
            <p className="suave">Olá, {sessao?.usuario.nome}. Aqui você verá como o negócio está agora.</p>
          </div>
        </div>
        <div className="indicadores">
          {INDICADORES.map((nome) => (
            <div className="cartao indicador" key={nome}>
              <span className="suave">{nome}</span>
              <strong>—</strong>
            </div>
          ))}
        </div>
        <p className="suave">
          Os números aparecem quando os módulos Financeiro e PDV estiverem prontos.
        </p>
      </section>
    );
  }

  const primeiro = MODULOS_MENU.find((modulo) => pode(modulo.codigo, 'VISUALIZAR'));
  if (primeiro) {
    return <Navigate to={primeiro.rota} replace />;
  }

  return (
    <div className="cartao">
      <h1>Sem acesso a módulos</h1>
      <p>
        O seu usuário ainda não tem acesso a nenhum módulo. Peça a um administrador para liberar as
        permissões.
      </p>
    </div>
  );
}
