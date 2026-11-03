import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/endpoints';
import { registrarAoExpirar } from '../api/http';
import type { Acao, Sessao } from '../api/types';
import { AuthContext, type AuthContextValor } from './AuthContext';
import { carregarSessao, limparSessao, salvarSessao } from './session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(() => carregarSessao());

  const sair = useCallback(() => {
    limparSessao();
    setSessao(null);
  }, []);

  // Se a API disser que o token nao vale mais (401), desloga.
  useEffect(() => {
    registrarAoExpirar(sair);
    return () => registrarAoExpirar(null);
  }, [sair]);

  // Desloga sozinho quando o token expira.
  useEffect(() => {
    if (!sessao) {
      return;
    }
    const restante = Math.max(sessao.expiraEm - Date.now(), 0);
    const temporizador = window.setTimeout(sair, restante);
    return () => window.clearTimeout(temporizador);
  }, [sessao, sair]);

  const entrar = useCallback(async (email: string, senha: string) => {
    const resposta = await authApi.login(email, senha);
    const nova: Sessao = {
      token: resposta.accessToken,
      expiraEm: Date.now() + resposta.expiresInSeconds * 1000,
      usuario: resposta.usuario,
      permissoes: resposta.permissoes,
    };
    salvarSessao(nova);
    setSessao(nova);
  }, []);

  const pode = useCallback(
    (modulo: string, acao: Acao) => sessao?.permissoes.includes(`${modulo}:${acao}`) ?? false,
    [sessao],
  );

  const valor = useMemo<AuthContextValor>(
    () => ({ sessao, entrar, sair, pode, ehAdmin: sessao?.usuario.tipo === 'ADMIN' }),
    [sessao, entrar, sair, pode],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
