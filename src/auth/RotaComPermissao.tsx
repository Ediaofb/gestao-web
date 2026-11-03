import { Outlet } from 'react-router-dom';
import { SemPermissaoPage } from '../pages/SemPermissaoPage';
import { useAuth } from './useAuth';

/**
 * So deixa passar quem pode VISUALIZAR o modulo. Isto esconde a tela; quem de fato
 * protege os dados e a API, que confere as permissoes de novo em cada chamada.
 */
export function RotaComPermissao({ modulo }: { modulo: string }) {
  const { pode } = useAuth();

  if (!pode(modulo, 'VISUALIZAR')) {
    return <SemPermissaoPage />;
  }
  return <Outlet />;
}
