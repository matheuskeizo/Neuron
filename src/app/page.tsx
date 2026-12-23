import { Abertura } from "@/secoes/abertura";
import { Camera } from "@/secoes/camera";
import { Neuron } from "@/secoes/neuron";
import { Noite } from "@/secoes/noite";
import { Painel } from "@/secoes/painel";
import { Piloto } from "@/secoes/piloto";
import { Privacidade } from "@/secoes/privacidade";
import { Relatorio } from "@/secoes/relatorio";
import { Teste } from "@/secoes/teste";

export default function Pagina() {
  return (
    <>
      <a
        href="#conteudo"
        className="absolute left-4 top-4 z-50 -translate-y-24 rounded-md bg-porcelana px-4 py-2 font-medium focus:translate-y-0"
      >
        Ir para o conteúdo
      </a>
      <main id="conteudo">
        <Abertura />
        <Teste />
        <Painel />
        <Noite />
        <Relatorio />
        <Camera />
        <Privacidade />
        <Piloto />
      </main>
      <Neuron />
    </>
  );
}
