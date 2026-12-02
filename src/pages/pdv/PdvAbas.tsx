import { NavLink } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';

/** Navegacao interna do modulo: Nova venda | Vendas. */
export function PdvAbas() {
  const { pode } = useAuth();
  return (
    <nav className="abas no-print" aria-label="PDV">
      {pode('PDV', 'CRIAR') && (
        <NavLink to="/pdv" end className={({ isActive }) => (isActive ? 'aba ativa' : 'aba')}>
          Nova venda
        </NavLink>
      )}
      <NavLink to="/pdv/vendas" className={({ isActive }) => (isActive ? 'aba ativa' : 'aba')}>
        Vendas
      </NavLink>
    </nav>
  );
}
