import type { Metadata } from "next";
import ShopSealed from "@/components/shop/ShopSealed";
import { SHOP_OPEN } from "@/lib/flags";
import { NOINDEX } from "@/lib/seo";

// Con la tienda en "Próximamente" no se indexa nada de /tienda (aún no hay contenido real que mostrar).
export const metadata: Metadata = SHOP_OPEN ? {} : { robots: NOINDEX };

export default function TiendaLayout({ children }: { children: React.ReactNode }) {
  return SHOP_OPEN ? <>{children}</> : <ShopSealed>{children}</ShopSealed>;
}
