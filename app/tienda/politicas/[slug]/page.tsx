import type { Metadata } from "next";
import { PolicyPage } from "@/components/shop/Pages";
import { POLICIES, policyBySlug } from "@/lib/legal";

export function generateStaticParams() {
  return POLICIES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = policyBySlug(slug);
  return { title: `${p?.title ?? "Legal"} · Fronti Collection`, robots: { index: false, follow: true } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PolicyPage slug={slug} />;
}
