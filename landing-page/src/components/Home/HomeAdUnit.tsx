import { useEffect, useRef, useState } from "react";
import { mountAdUnit } from "@/lib/home-ad.mjs";

export default function HomeAdUnit({ client, slot }: { client: string; slot: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"pending" | "filled" | "failed">("pending");

  useEffect(() => {
    const host = mount.current;
    if (!host || !("IntersectionObserver" in window)) return;

    // Evita disputar a carga inicial com as animações do topo da landing.
    let unmount: (() => void) | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || !host.isConnected) return;
      observer.disconnect();
      unmount = mountAdUnit(host, client, slot, setStatus);
    }, { rootMargin: "600px 0px" });
    observer.observe(host);
    return () => {
      observer.disconnect();
      unmount?.();
    };
  }, [client, slot]);

  if (status === "failed") return null;
  const filled = status === "filled";
  return (
    <div
      className={`mx-auto w-full max-w-[760px] ${filled ? "py-8 text-zinc-400" : "h-0 overflow-hidden"}`}
      inert={!filled}
      role={filled ? "region" : undefined}
      aria-label={filled ? "Publicidade" : undefined}
    >
      {filled && <small className="mb-2 block text-center">Publicidade</small>}
      <div ref={mount} />
    </div>
  );
}
