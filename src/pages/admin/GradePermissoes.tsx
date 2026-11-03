import type { Acao, Permissao } from '../../api/types';
import { useAuth } from '../../auth/useAuth';

type Chave = 'visualizar' | 'criar' | 'editar' | 'excluir';

const COLUNAS: { chave: Chave; rotulo: string; codigo: Acao }[] = [
  { chave: 'visualizar', rotulo: 'Visualizar', codigo: 'VISUALIZAR' },
  { chave: 'criar', rotulo: 'Criar', codigo: 'CRIAR' },
  { chave: 'editar', rotulo: 'Editar', codigo: 'EDITAR' },
  { chave: 'excluir', rotulo: 'Excluir', codigo: 'EXCLUIR' },
];

/**
 * Marca ou desmarca uma acao mantendo a logica do menu:
 *  - marcar Criar/Editar/Excluir marca tambem Visualizar (sem ver o modulo, nao adianta);
 *  - desmarcar Visualizar desmarca as outras tres.
 */
function aplicar(linha: Permissao, chave: Chave, marcado: boolean): Permissao {
  const nova: Permissao = { ...linha };
  nova[chave] = marcado;
  if (chave === 'visualizar' && !marcado) {
    nova.criar = false;
    nova.editar = false;
    nova.excluir = false;
  }
  if (chave !== 'visualizar' && marcado) {
    nova.visualizar = true;
  }
  return nova;
}

/**
 * A grade de checkboxes: uma linha por modulo, uma coluna por acao.
 * Quem nao e administrador so consegue MARCAR o que ele mesmo possui (desmarcar pode sempre).
 */
export function GradePermissoes({
  linhas,
  nomes,
  desabilitado,
  aoMudar,
}: {
  linhas: Permissao[];
  /** codigo do modulo -> nome para exibir */
  nomes: Record<string, string>;
  desabilitado: boolean;
  aoMudar: (linhas: Permissao[]) => void;
}) {
  const { pode, ehAdmin } = useAuth();

  function editavel(linha: Permissao, chave: Chave, codigo: Acao): boolean {
    return !desabilitado && (ehAdmin || linha[chave] || pode(linha.modulo, codigo));
  }

  function alternarCelula(modulo: string, chave: Chave, marcado: boolean) {
    aoMudar(linhas.map((l) => (l.modulo === modulo ? aplicar(l, chave, marcado) : l)));
  }

  function alternarLinha(modulo: string, marcado: boolean) {
    aoMudar(
      linhas.map((linha) => {
        if (linha.modulo !== modulo) {
          return linha;
        }
        return COLUNAS.reduce(
          (atual, c) => (editavel(linha, c.chave, c.codigo) ? aplicar(atual, c.chave, marcado) : atual),
          linha,
        );
      }),
    );
  }

  function alternarColuna(chave: Chave, codigo: Acao, marcado: boolean) {
    aoMudar(linhas.map((l) => (editavel(l, chave, codigo) ? aplicar(l, chave, marcado) : l)));
  }

  return (
    <div className="tabela-rolagem">
      <table className="tabela grade">
        <thead>
          <tr>
            <th scope="col">Módulo</th>
            <th scope="col" className="centro">
              Tudo
            </th>
            {COLUNAS.map((c) => (
              <th scope="col" className="centro" key={c.chave}>
                <label className="grade-cabecalho">
                  <input
                    type="checkbox"
                    className="marca"
                    checked={linhas.length > 0 && linhas.every((l) => l[c.chave])}
                    disabled={desabilitado}
                    onChange={(e) => alternarColuna(c.chave, c.codigo, e.target.checked)}
                    aria-label={`Marcar ou desmarcar ${c.rotulo} em todos os módulos`}
                  />
                  <span>{c.rotulo}</span>
                </label>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((linha) => {
            const nome = nomes[linha.modulo] ?? linha.modulo;
            return (
              <tr key={linha.modulo}>
                <th scope="row">{nome}</th>
                <td className="centro">
                  <input
                    type="checkbox"
                    className="marca"
                    checked={COLUNAS.every((c) => linha[c.chave])}
                    disabled={desabilitado}
                    onChange={(e) => alternarLinha(linha.modulo, e.target.checked)}
                    aria-label={`Marcar ou desmarcar tudo em ${nome}`}
                  />
                </td>
                {COLUNAS.map((c) => (
                  <td className="centro" key={c.chave}>
                    <input
                      type="checkbox"
                      className="marca"
                      checked={linha[c.chave]}
                      disabled={!editavel(linha, c.chave, c.codigo)}
                      onChange={(e) => alternarCelula(linha.modulo, c.chave, e.target.checked)}
                      aria-label={`${nome}: ${c.rotulo}`}
                    />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
