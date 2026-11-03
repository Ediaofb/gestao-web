import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { MODULOS_MENU } from '../modules';

/** Estrutura de todas as telas internas: menu lateral, barra de status e o conteudo. */
export function Layout() {
  const { sessao, sair, pode } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);

  // O menu mostra so os modulos que o usuario pode visualizar.
  const itens = MODULOS_MENU.filter((modulo) => pode(modulo.codigo, 'VISUALIZAR'));
  const usuario = sessao?.usuario;

  return (
    <div className="app">
      <aside className={menuAberto ? 'menu aberto' : 'menu'} aria-label="Menu principal">
        <div className="menu-marca">Lydero</div>
        <nav>
          {itens.length === 0 ? (
            <p className="menu-vazio">Nenhum módulo liberado para o seu usuário.</p>
          ) : (
            <ul>
              {itens.map((modulo) => (
                <li key={modulo.codigo}>
                  <NavLink
                    to={modulo.rota}
                    end={modulo.rota === '/'}
                    className={({ isActive }) => (isActive ? 'ativo' : undefined)}
                    onClick={() => setMenuAberto(false)}
                  >
                    {modulo.nome}
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </nav>
      </aside>
      {menuAberto && <div className="menu-fundo" onClick={() => setMenuAberto(false)} />}

      <div className="principal">
        <header className="topo">
          <button
            type="button"
            className="btn-menu"
            aria-label="Abrir o menu"
            onClick={() => setMenuAberto(true)}
          >
            ☰
          </button>
          <div className="topo-status">
            <span className="topo-usuario">
              <strong>{usuario?.nome}</strong>
              <span className="suave">{usuario?.tipo === 'ADMIN' ? 'Administrador' : 'Usuário'}</span>
            </span>
            <button type="button" className="btn btn-pequeno" onClick={sair}>
              Sair
            </button>
          </div>
        </header>
        <main className="conteudo">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
