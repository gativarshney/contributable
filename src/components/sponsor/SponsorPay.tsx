"use client";

import { useState } from "react";
import { CopyButton } from "@/components/site/CopyButton";
import { Heart } from "@/components/site/Heart";

export interface PayOption {
  /** Rupees, or null for "you choose in your UPI app". */
  rupees: number | null;
  label: string;
  link: string;
  qr: { size: number; d: string };
}

/**
 * The QR code and the amount picker. Picking an amount redraws the QR with it filled
 * in, so a laptop visitor scans and a phone visitor taps, for the same amount. Renders
 * two grid children of the Sponsor card: the QR, then the controls.
 */
export function SponsorPay({
  options,
  upiId,
  name,
}: {
  options: PayOption[];
  upiId: string;
  name: string;
}) {
  // Starts on "any amount": a QR with an amount in it cannot be changed in most apps.
  const [picked, setPicked] = useState(options.length - 1);
  const option = options[picked];
  const amount = option.rupees === null ? null : `₹${option.rupees}`;

  return (
    <>
      <figure className="rise relative mx-auto w-fit [--rise-delay:270ms] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        <div className="qr-ring rounded-[22px] p-[3px]">
          <div className="relative overflow-hidden rounded-[19px] bg-white">
            <svg
              key={picked}
              viewBox={`0 0 ${option.qr.size} ${option.qr.size}`}
              role="img"
              aria-label={`UPI QR code for ${upiId}${amount ? `, ${amount}` : ""}`}
              shapeRendering="crispEdges"
              className="qr-pop size-52 sm:size-60"
            >
              <path d={option.qr.d} fill="#111" />
            </svg>
            <span className="qr-scan" aria-hidden="true" />
          </div>
        </div>
        <figcaption className="text-ink-2 mt-2.5 text-center text-xs" aria-live="polite">
          {amount ? (
            <>
              Scan to send <span className="text-heart font-semibold">{amount}</span>
            </>
          ) : (
            "Scan with any UPI app"
          )}
        </figcaption>
      </figure>

      <div className="rise relative [--rise-delay:360ms] lg:max-w-md">
        <p id="amount-label" className="text-ink-3 mb-2 text-xs">
          Pick an amount, or choose your own
        </p>
        <ul aria-labelledby="amount-label" className="grid grid-cols-4 gap-2">
          {options.map((item, i) => (
            <li key={item.label}>
              <button
                type="button"
                aria-pressed={i === picked}
                onClick={() => setPicked(i)}
                className="amount-chip flex w-full cursor-pointer flex-col items-center rounded-2xl py-2.5"
              >
                <span className="num text-base font-semibold">
                  {item.rupees === null ? "Any" : `₹${item.rupees}`}
                </span>
                <span className="text-[11px] opacity-80">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>

        <a
          href={option.link}
          className="sponsor-cta mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 font-medium text-white md:hidden"
        >
          <Heart className="size-4 [&_.heart-shape]:fill-white" />
          {amount ? `Send ${amount} with UPI` : "Open my UPI app"}
        </a>

        <div className="border-hair-strong bg-bg-2/60 mt-3 flex items-center justify-between gap-3 rounded-2xl border p-2 pl-4">
          <div className="min-w-0">
            <p className="text-ink-3 text-xs">UPI ID</p>
            <p className="num truncate font-medium">{upiId}</p>
          </div>
          <CopyButton text={upiId} label="Copy" />
        </div>
        <p className="text-ink-3 mt-3 text-xs">
          Paid to {name}. Payments go straight to a personal account; nothing about you is
          stored here.
        </p>
      </div>
    </>
  );
}
