import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

/** Barra quem nao esta logado e manda para o login (lembrando para onde ia). */
export function RotaProtegida() {
  const { sessao } = useAuth();
  const local = useLocation();

  if (!sessao) {
    return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  }
  return <Outlet />;
}
