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

export function TradePartnerLinkBuilder() {
  const [codeInput, setCodeInput] = useState<string>("");
  const [copiedType, setCopiedType] = useState<"wholesale" | "retail" | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const attr = captureAttribution() || getAttribution();
    const resolvedRef = (urlParams.get("ref") || attr?.ref || "").trim().toUpperCase();
    if (resolvedRef) {
      setCodeInput(resolvedRef);
    }
  }, []);

  const sanitizedCode = codeInput.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const effectiveCode = sanitizedCode || "YOUR_AGENCY_CODE";

  const wholesaleUrl = `https://www.asiagolfspecialists.com/trade-portal/?ref=${encodeURIComponent(effectiveCode)}&utm_source=trade_partner&utm_medium=b2b_portal&utm_campaign=2027_peak_release`;
  const retailShareUrl = `https://www.asiagolfspecialists.com/tours/vietnam-central-coast/?ref=${encodeURIComponent(effectiveCode)}&utm_source=trade_partner&utm_medium=advisor_share&utm_campaign=client_preview`;

  const copyLink = async (type: "wholesale" | "retail", url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedType(type);
      const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({
        event: "trade_partner_link_copied",
        link_type: type,
        referral_code: effectiveCode,
      });
      setTimeout(() => setCopiedType(null), 2500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div
      style={{
        marginTop: "2.25rem",
        padding: "1.35rem 1.5rem",
        borderRadius: "12px",
        backgroundColor: "rgba(15, 23, 42, 0.85)",
        border: "1px solid rgba(212, 175, 55, 0.35)",
        textAlign: "left",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          marginBottom: "0.9rem",
        }}
      >
        <div>
          <div
            style={{
              color: "#D4AF37",
              fontSize: "0.74rem",
              fontWeight: 800,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              marginBottom: "0.2rem",
            }}
          >
            30-Day Partner Attribution &amp; Client-Safe Share Link Generator
          </div>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "rgba(248, 250, 252, 0.78)", lineHeight: 1.5 }}>
            Enter your Agency or Pro-Shop Code to generate tracked wholesale tariff links or client-safe retail tour previews (auto-credits your agency for 30 days without exposing nett rates).
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <label htmlFor="partner-code-builder" style={{ fontSize: "0.75rem", color: "#D4AF37", fontWeight: 700, textTransform: "uppercase" }}>
            Agency Code:
          </label>
          <input
            id="partner-code-builder"
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="e.g. GOLFCLUB_SYD"
            style={{
              padding: "0.5rem 0.75rem",
              borderRadius: "6px",
              border: "1px solid rgba(212, 175, 55, 0.45)",
              backgroundColor: "rgba(2, 6, 23, 0.85)",
              color: "#F8FAFC",
              fontSize: "0.84rem",
              fontWeight: 700,
              letterSpacing: "0.06em",
              width: "175px",
            }}
          />
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
        <button
          type="button"
          onClick={() => copyLink("retail", retailShareUrl)}
          style={{
            padding: "0.6rem 1.05rem",
            borderRadius: "6px",
            backgroundColor: "#D4AF37",
            color: "#020617",
            border: "none",
            fontSize: "0.8rem",
            fontWeight: 800,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          {copiedType === "retail" ? "✓ Copied Client-Safe Retail Link" : "Copy Client-Safe Retail Tour Link (?ref=" + effectiveCode + ")"}
        </button>
        <button
          type="button"
          onClick={() => copyLink("wholesale", wholesaleUrl)}
          style={{
            padding: "0.6rem 1.05rem",
            borderRadius: "6px",
            backgroundColor: "transparent",
            color: "#D4AF37",
            border: "1px solid rgba(212, 175, 55, 0.5)",
            fontSize: "0.8rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          {copiedType === "wholesale" ? "✓ Copied Internal Desk Link" : "Copy Colleague Wholesale Desk Link"}
        </button>
      </div>
    </div>
  );
}
