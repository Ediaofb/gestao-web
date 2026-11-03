export function EmConstrucaoPage({ nome }: { nome: string }) {
  return (
    <section>
      <div className="cabecalho-pagina">
        <h1>{nome}</h1>
      </div>
      <div className="cartao">
        <p>Este módulo ainda está em construção.</p>
      </div>
    </section>
  );
}
