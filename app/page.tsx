import type { Metadata } from "next";
import HomeHUD from "@/components/museum/HomeHUD";
import { SeoHome } from "@/components/SeoText";
import { DESCRIPTION, TITLE_DEFAULT } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: TITLE_DEFAULT },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <HomeHUD />
      <SeoHome />
    </>
  );
}
