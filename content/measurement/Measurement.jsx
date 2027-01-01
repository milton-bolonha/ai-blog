import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Script from "next/script";
import { activate, deactivate, locationPath, observeActions, observeReading, pageView } from "./events.cjs";

const id = process.env.PUBLIC_MEASUREMENT_ID;
const choiceKey = "escola:medicao:v1";
const eventName = "escola:preferencias";
const denied = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";

function readChoice() {
  try { return localStorage.getItem(choiceKey); } catch { return null; }
}

export function MeasurementPreferences() {
  return id ? (
    <button type="button" style={{ color: "inherit", textDecoration: "underline", cursor: "pointer" }}
      onClick={() => window.dispatchEvent(new Event(eventName))}>Preferências de medição</button>
  ) : null;
}

const panel = {
  position: "fixed", bottom: "max(12px, env(safe-area-inset-bottom))", left: "12px", width: "min(350px, 100vw - 24px)",
  zIndex: 2000, background: "#19191c", color: "#fff", font: "14px/1.45 system-ui,sans-serif", padding: "14px",
  borderRadius: "12px", boxShadow: "0 4px 20px #0003", maxHeight: "45vh", overflow: "auto", boxSizing: "border-box",
};
const button = { cursor: "pointer", font: "inherit", fontWeight: 600, border: "1px solid #ffd400",
  borderRadius: "8px", padding: "8px 14px", color: "#ffd400", background: "transparent" };

export default function Measurement({ article = "" }) {
  const router = useRouter();
  const [state, setState] = useState("pending");
  const consent = useRef(false);
  const apply = useCallback(value => {
    const allowed = !denied() && value === "allow";
    if (allowed) activate(id);
    else if (consent.current) {
      // O script já baixado não pode ser descarregado na mesma página.
      deactivate();
      window.location.reload();
      return;
    }
    consent.current = allowed;
    setState(allowed ? "allow" : denied() || value === "deny" ? "deny" : "ask");
  }, []);
  useEffect(() => {
    if (!id || !locationPath()) return;
    const reopen = () => setState("ask");
    const changed = event => {
      if (event.key === choiceKey || !event.key) apply(readChoice());
    };
    const initial = window.setTimeout(() => apply(readChoice()), 0);
    window.addEventListener(eventName, reopen);
    window.addEventListener("storage", changed);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener(eventName, reopen);
      window.removeEventListener("storage", changed);
    };
  }, [apply]);

  useEffect(() => {
    if (state === "allow") return observeActions();
  }, [state]);
  useEffect(() => {
    if (state !== "allow" || !router.isReady) return;
    pageView(article);
    if (article) return observeReading();
  }, [state, router.isReady, router.asPath, article]);

  if (state === "allow") {
    const file = id.startsWith("GTM-") ? "gtm.js" : "gtag/js";
    return <Script src={`https://www.googletagmanager.com/${file}?id=${id}`}
      referrerPolicy="origin" strategy="afterInteractive" />;
  }
  if (state !== "ask") return null;
  function select(choice) {
    try { localStorage.setItem(choiceKey, choice); } catch { /* Escolha apenas nesta página. */ }
    apply(choice);
  }
  return (
    <aside aria-label="Preferências de medição" style={panel}>
      {denied() ? "Medição desativada pela preferência do seu navegador." :
        "Podemos usar o Google Analytics para entender quais leituras ajudam você a escolher um produto? A escolha é opcional e pode ser revista no rodapé."}
      <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
        <button type="button" style={button} onClick={() => select("deny")}>{denied() ? "Fechar" : "Recusar"}</button>
        {!denied() && <button type="button" style={button} onClick={() => select("allow")}>Aceitar</button>}
      </div>
    </aside>
  );
}
