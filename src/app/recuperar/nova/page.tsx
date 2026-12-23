import type { Metadata } from "next";
import { FormularioNovaSenha } from "@/restaurante/formularios";
import { Moldura } from "@/restaurante/moldura";

export const metadata: Metadata = {
  title: "Criar nova senha",
  robots: { index: false },
};

export default function PaginaNovaSenha() {
  return (
    <Moldura titulo="Criar nova senha">
      <FormularioNovaSenha />
    </Moldura>
  );
}
