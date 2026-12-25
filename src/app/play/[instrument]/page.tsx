import { notFound } from "next/navigation";
import { catalog } from "../../../instruments/registry";
import Studio from "../../../features/Studio";
export function generateStaticParams() {
  return catalog.map((s) => ({ instrument: s.id }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ instrument: string }>;
}) {
  const { instrument } = await params;
  if (!catalog.some((i) => i.id === instrument)) notFound();
  return <Studio key={instrument} id={instrument} />;
}
