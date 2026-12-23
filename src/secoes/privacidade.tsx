export function Privacidade() {
  return (
    <section className="bg-nevoa">
      <div className="margem respiro grid gap-x-20 gap-y-8 lg:grid-cols-[1fr_1.1fr]">
        <h2 className="text-titulo">A equipe vê a mesa, não quem está nela</h2>
        <div className="max-w-[40rem] space-y-5 text-xl leading-relaxed text-texto-claro">
          <p>
            <b className="font-medium text-noite">
              A Maitê separa funções sem exigir reconhecimento facial.
            </b>{" "}
            Os avisos falam da mesa que espera, nunca de quem a atende. Ela não
            foi feita para dar nota a garçom.
          </p>
          <p>
            Antes do piloto, combinamos com o restaurante quem pode ver os
            registros e as imagens, por quanto tempo ficam guardados e como são
            descartados.
          </p>
        </div>
      </div>
    </section>
  );
}
