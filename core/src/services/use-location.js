import { useEffect, useState } from "react";

export const hasLocationPlaceholder = text => /{{(?:city|state)}}/.test(text);

// Existing templates use their own city/state fallbacks while the lookup is pending.
export default function useLocation(endpoint) {
  const [location, setLocation] = useState({ city: null, state: null });

  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (!response.ok) return;
        const { geo } = await response.json();
        if (!controller.signal.aborted) {
          setLocation({ city: geo?.city || "Los Angeles", state: geo?.subdivision?.name || "California" });
        }
      } catch {
        // Geolocation is optional on static hosts.
      }
    }
    load();
    return () => controller.abort();
  }, [endpoint]);

  return location;
}
