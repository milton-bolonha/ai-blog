import { useEffect, useRef, useState } from "react";
import { mountAdUnit } from "../lib/adsense-runtime.cjs";
import { adUnitSettings } from "../lib/public-google-settings";

function ConfiguredAd({ client, slot }) {
  const mount = useRef(null);
  const [status, setStatus] = useState("pending");
  useEffect(() => mountAdUnit(mount.current, client, slot, setStatus), [client, slot]);

  if (status === "failed") return null;
  const filled = status === "filled";
  return (
    <div className="blog-ad-unit" data-filled={filled || undefined} inert={!filled}
      role={filled ? "region" : undefined} aria-label={filled ? "Publicidade" : undefined}>
      {filled && <small>Publicidade</small>}
      <div ref={mount} />
    </div>
  );
}

export default function AdUnit() {
  return adUnitSettings ? <ConfiguredAd {...adUnitSettings} /> : null;
}
