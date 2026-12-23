import qrcode from "qrcode-generator";

/**
 * Where thanks can be sent. UPI_ID in the environment replaces the default without a
 * code change; an ID that is not valid hides the Sponsor button and page.
 */
const DEFAULT_UPI_ID = "gativarshney@axl";
const VPA = /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9.-]{1,63}$/;

export interface Sponsor {
  upiId: string;
  name: string;
  /** Opens the payer's UPI app with the ID filled in; they choose the amount. */
  link: string;
  /** The same, with an amount in rupees already filled in (they can still change it). */
  linkFor: (rupees: number) => string;
}

export function getSponsor(): Sponsor | null {
  const upiId = (process.env.UPI_ID ?? "").trim() || DEFAULT_UPI_ID;
  if (!VPA.test(upiId)) return null;
  const name = (process.env.UPI_NAME ?? "").trim() || "Gati Varshney";
  const build = (rupees?: number) => {
    const query = new URLSearchParams({
      pa: upiId,
      pn: name,
      ...(rupees ? { am: rupees.toFixed(2) } : {}),
      cu: "INR",
      tn: "Thanks for Contributable",
    });
    // UPI apps read the ID and spaces most reliably unescaped and as %20.
    const search = query.toString().replace(/\+/g, "%20").replace(/%40/g, "@");
    return `upi://pay?${search}`;
  };
  return { upiId, name, link: build(), linkFor: build };
}

/** The payment link as a QR code: one SVG path of dark modules on a quiet zone. */
export function qrSvgPath(text: string): { size: number; d: string } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const quiet = 4;
  let d = "";
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) d += `M${col + quiet} ${row + quiet}h1v1h-1z`;
    }
  }
  return { size: count + quiet * 2, d };
}
