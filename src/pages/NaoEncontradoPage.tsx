import { Link } from 'react-router-dom';

export function NaoEncontradoPage() {
  return (
    <div className="cartao">
      <h1>Página não encontrada</h1>
      <p>O endereço que você acessou não existe.</p>
      <Link className="btn" to="/">
        Voltar ao início
      </Link>
    </div>
  );
}
