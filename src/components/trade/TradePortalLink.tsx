"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { captureAttribution, getAttribution } from "@/lib/attribution";

function buildPartnerQuery(): string {
  if (typeof window === "undefined") return "";
  const urlParams = new URLSearchParams(window.location.search);
  const attr = captureAttribution() || getAttribution();
  const out = new URLSearchParams();

  const ref = (urlParams.get("ref") || attr?.ref || "").trim().toUpperCase();
  if (ref) out.set("ref", ref);

  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const) {
    const val = (urlParams.get(key) || attr?.[key] || "").trim();
    if (val) out.set(key, val);
  }

  const qs = out.toString();
  return qs ? `?${qs}` : "";
}

export function TradePartnerBadge() {
  const [partnerCode, setPartnerCode] = useState<string>("");

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const attr = captureAttribution() || getAttribution();
    const resolvedRef = (urlParams.get("ref") || attr?.ref || "").trim().toUpperCase();
    if (resolvedRef) {
      setPartnerCode(resolvedRef);
    }

    const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({
      event: "trade_portal_index_view",
      venue_type: "trade_portal",
      referral_code: resolvedRef || undefined,
      utm_source: attr?.utm_source || undefined,
      utm_medium: attr?.utm_medium || undefined,
      utm_campaign: attr?.utm_campaign || undefined,
    });
  }, []);

  if (!partnerCode) return null;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.5rem",
        padding: "0.45rem 1.05rem",
        marginBottom: "1rem",
        borderRadius: "999px",
        backgroundColor: "rgba(34, 197, 94, 0.14)",
        border: "1px solid rgba(34, 197, 94, 0.45)",
        color: "#86EFAC",
        fontSize: "0.78rem",
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
      }}
    >
      <span>●</span>
      <span>Partner Desk Active: {partnerCode}</span>
    </div>
  );
}

interface TradePortalLinkProps {
  href: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export function TradePortalLink({ href, style, children }: TradePortalLinkProps) {
  const [resolvedHref, setResolvedHref] = useState<string>(href);

  useEffect(() => {
    const qs = buildPartnerQuery();
    if (qs) {
      setResolvedHref(`${href}${qs}`);
    }
  }, [href]);

  return (
    <Link href={resolvedHref} style={style}>
      {children}
    </Link>
  );
}
