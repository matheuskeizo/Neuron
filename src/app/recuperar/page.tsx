import type { Metadata } from "next";
import { FormularioRecuperar } from "@/restaurante/formularios";
import { Moldura } from "@/restaurante/moldura";

export const metadata: Metadata = { title: "Recuperar senha" };

export default function PaginaRecuperar() {
  return (
    <Moldura titulo="Recuperar senha">
      <FormularioRecuperar />
    </Moldura>
  );
}
