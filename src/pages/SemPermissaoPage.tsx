import { Link } from 'react-router-dom';

export function SemPermissaoPage() {
  return (
    <div className="cartao">
      <h1>Sem permissão</h1>
      <p>Você não tem permissão para acessar esta área. Se precisar dela, fale com um administrador.</p>
      <Link className="btn" to="/">
        Voltar ao início
      </Link>
    </div>
  );
}
