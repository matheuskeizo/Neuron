import type { Metadata } from "next";
import Link from "next/link";
import { LogoNeuron } from "@/marca/logos";
import { Neuron } from "@/secoes/neuron";

export const metadata: Metadata = { title: "Política de privacidade" };

const SECOES = [
  [
    "O que coletamos",
    "Só o que você preenche. Na candidatura: nome, restaurante, cidade, e-mail, WhatsApp, faixa de mesas e se há câmeras no salão. Na área do restaurante: e-mail, senha, responsável, dados do restaurante, lista de mesas e horários de movimento de cada mesa. A senha é guardada de forma que nem a nossa equipe consegue ler. Usamos um único cookie, que mantém você conectado à sua conta. Não há cookies de publicidade nem ferramentas de rastreamento.",
  ],
  [
    "Para que usamos",
    "Para avaliar a candidatura, falar com você sobre o piloto da Maitê e manter o cadastro do seu restaurante. O uso se baseia na autorização que você marca ao enviar cada formulário. Não vendemos seus dados.",
  ],
  [
    "Quem tem acesso",
    "A equipe da Neuron e os fornecedores que hospedam o site e o banco de dados, apenas para manter o serviço funcionando.",
  ],
  [
    "Seus direitos",
    "Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir acesso, correção ou exclusão dos seus dados e retirar a autorização quando quiser. Faça o pedido respondendo a qualquer mensagem nossa.",
  ],
  [
    "Imagens das câmeras",
    "Este site não recebe imagens. No teste da IA e na câmera do salão, a imagem é analisada no seu aparelho e não é enviada nem gravada; só os horários de chegada e saída de cada mesa vão para a conta do restaurante. O tratamento de imagens no piloto terá regras próprias, combinadas com cada restaurante antes do início.",
  ],
];

export default function Privacidade() {
  return (
    <>
      <header className="bg-noite">
        <div className="margem py-6">
          <Link href="/" className="inline-block text-porcelana">
            <LogoNeuron className="h-8 w-auto" />
          </Link>
        </div>
      </header>
      <main className="margem respiro">
        <h1 className="text-titulo">Política de privacidade</h1>
        <div className="mt-12 max-w-[42rem] space-y-10">
          {SECOES.map(([nome, texto]) => (
            <section key={nome}>
              <h2 className="text-xl font-medium tracking-tight">{nome}</h2>
              <p className="mt-2 text-lg leading-relaxed text-texto-claro">
                {texto}
              </p>
            </section>
          ))}
        </div>
      </main>
      <Neuron />
    </>
  );
}
