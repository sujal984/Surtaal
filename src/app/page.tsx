"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { read } from "../features/settings";
import { catalog } from "../instruments/registry";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const last = read().recent[0];
    const id = catalog.find((item) => item.id === last)?.id ?? "tabla";
    router.replace("/play/" + id + location.hash);
  }, [router]);
  return (
    <main style={{ padding: "3rem", textAlign: "center" }}>
      Opening Surtaal… <Link href="/play/tabla">Open tabla</Link>
    </main>
  );
}
