"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    goatcounter?: { count?: (vars?: { path?: string }) => void };
  }
}

/**
 * Counts visits with GoatCounter, which keeps the totals for good (Vercel's own view
 * goes back only 30 days). No cookies and no personal data. The layout stays mounted
 * between pages, so each new path is counted here rather than on script load.
 */
export function VisitCounter({ code }: { code: string }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) window.goatcounter?.count?.({ path: pathname });
  }, [ready, pathname]);

  return (
    <Script
      src="https://gc.zgo.at/count.js"
      strategy="afterInteractive"
      data-goatcounter={`https://${code}.goatcounter.com/count`}
      data-goatcounter-settings='{"no_onload": true}'
      onLoad={() => setReady(true)}
    />
  );
}
