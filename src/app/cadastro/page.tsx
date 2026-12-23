import type { Metadata } from "next";
import { FormularioCadastro } from "@/restaurante/formularios";
import { Moldura } from "@/restaurante/moldura";

export const metadata: Metadata = { title: "Cadastrar restaurante" };

export default function PaginaCadastro() {
  return (
    <Moldura titulo="Cadastrar restaurante">
      <FormularioCadastro />
    </Moldura>
  );
}
