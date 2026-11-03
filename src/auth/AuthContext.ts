import { createContext } from 'react';
import type { Acao, Sessao } from '../api/types';

export interface AuthContextValor {
  /** null quando ninguem esta logado. */
  sessao: Sessao | null;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => void;
  /** Ex.: pode('ESTOQUE', 'CRIAR'). */
  pode: (modulo: string, acao: Acao) => boolean;
  ehAdmin: boolean;
}

export const AuthContext = createContext<AuthContextValor | null>(null);
