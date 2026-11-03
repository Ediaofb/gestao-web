import { useCallback, useEffect, useState } from 'react';
import { mensagemDeErro } from '../api/http';

interface Estado<T> {
  carregando: boolean;
  erro: string | null;
  dados: T | null;
}

/**
 * Carrega dados da API quando a tela abre (e de novo se algum valor de "deps" mudar).
 * Devolve { dados, erro, carregando } e a funcao "recarregar".
 */
export function useApi<T>(buscar: () => Promise<T>, deps: readonly unknown[]) {
  const [estado, setEstado] = useState<Estado<T>>({ carregando: true, erro: null, dados: null });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let cancelado = false;
    buscar()
      .then((dados) => {
        if (!cancelado) {
          setEstado({ carregando: false, erro: null, dados });
        }
      })
      .catch((erro: unknown) => {
        if (!cancelado) {
          setEstado({ carregando: false, erro: mensagemDeErro(erro), dados: null });
        }
      });
    return () => {
      cancelado = true;
    };
    // "buscar" e recriada a cada renderizacao; quem decide quando recarregar sao "deps" e "tentativa".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tentativa]);

  const recarregar = useCallback(() => {
    setEstado((anterior) => ({ ...anterior, carregando: true, erro: null }));
    setTentativa((n) => n + 1);
  }, []);

  return { ...estado, recarregar };
}
