import { createClient } from '@supabase/supabase-js';
import { createHash } from 'crypto';
import type { Database } from './database.types';

// ============================================================
// AGS Supabase Client
// Project: fmbkszbjtoqmswaxvbqa | Region: Singapore (ap-southeast-1)
// ============================================================

// ─────────────────────────────────────────────────────────────
// Typed convenience aliases — import these in API routes
// ─────────────────────────────────────────────────────────────
export type DbWebInquiryInsert     = Database['public']['Tables']['web_inquiries']['Insert'];
export type DbTournamentInsert     = Database['public']['Tables']['tournament_signups']['Insert'];
export type DbConsentLogInsert     = Database['public']['Tables']['consent_logs']['Insert'];
export type DbBehavioralEvtInsert  = Database['public']['Tables']['behavioral_events']['Insert'];

// ─────────────────────────────────────────────────────────────
// Browser-safe client (read-only, RLS blocks all table access)
// ─────────────────────────────────────────────────────────────
export function getSupabaseBrowserClient() {
  const url     = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  if (!url || !anonKey) throw new Error('[AGS] Missing Supabase public env vars');
  return createClient<Database>(url, anonKey);
}

// ─────────────────────────────────────────────────────────────
// Server-side admin client — NEVER expose service_role to browser
// All API routes use this to bypass RLS for writes
// ─────────────────────────────────────────────────────────────
let _serverClient: ReturnType<typeof createClient<Database>> | null = null;

export function getSupabaseServerClient() {
  const url            = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !serviceRoleKey) {
    throw new Error('[AGS] Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  if (!_serverClient) {
    _serverClient = createClient<Database>(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return _serverClient;
}

// ─────────────────────────────────────────────────────────────
// Privacy Utilities
// GDPR Art. 25 + Decree 356 Art. 28 — never store raw IPs
// ─────────────────────────────────────────────────────────────

/** SHA-256 hash of an IP address. Returns null for unknown/blank IPs. */
export function hashIp(rawIp: string | null | undefined): string | null {
  if (!rawIp || rawIp === 'unknown') return null;
  const cleanIp = rawIp.split(':').length > 2 ? rawIp : rawIp.split(':')[0];
  return createHash('sha256').update(cleanIp).digest('hex');
}

/** Always returns a 64-char SHA-256 hex digest for NOT NULL ip_hash columns. */
export function safeIpHash(rawIp: string | null | undefined): string {
  return hashIp(rawIp) ?? createHash('sha256').update('unknown-ip').digest('hex');
}

/** SHA-256 hash of a user-agent string. */
export function hashUserAgent(ua: string | null | undefined): string | null {
  if (!ua) return null;
  return createHash('sha256').update(ua).digest('hex');
}

/** Coerce group-size strings ("4", "12+", "8 Golfers") into a Postgres smallint (1..500). */
export function parseGroupSizeInt(raw: string | number | null | undefined, fallback = 4): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.min(500, Math.max(1, Math.round(raw)));
  }
  const match = String(raw || '').match(/\d+/);
  if (!match) return fallback;
  const n = parseInt(match[0], 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(500, n);
}

const MONTH_MAP: Record<string, string> = {
  january: '01', jan: '01',
  february: '02', feb: '02',
  march: '03', mar: '03',
  april: '04', apr: '04',
  may: '05',
  june: '06', jun: '06',
  july: '07', jul: '07',
  august: '08', aug: '08',
  september: '09', sep: '09', sept: '09',
  october: '10', oct: '10',
  november: '11', nov: '11',
  december: '12', dec: '12',
};

/** Parse natural-language travel windows ("March 2027", "January 2027 (Peak)") to YYYY-MM-01 or null. */
export function parseTravelDateIso(monthOrText?: string | null, year?: string | null): string | null {
  const combined = `${monthOrText || ''} ${year || ''}`.trim();
  if (!combined) return null;
  const isoMatch = combined.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const yearMatch = combined.match(/\b(20[2-4]\d)\b/);
  if (!yearMatch) return null;
  const lower = combined.toLowerCase();
  for (const [name, mm] of Object.entries(MONTH_MAP)) {
    if (new RegExp(`\\b${name}\\b`, 'i').test(lower)) {
      return `${yearMatch[1]}-${mm}-01`;
    }
  }
  return `${yearMatch[1]}-01-01`;
}

const NATIONALITY_ISO_MAP: Record<string, string> = {
  australian: 'AU', australia: 'AU', aussie: 'AU', aus: 'AU',
  'new zealand': 'NZ', kiwi: 'NZ', nz: 'NZ',
  british: 'GB', uk: 'GB', 'united kingdom': 'GB', england: 'GB', scottish: 'GB',
  american: 'US', usa: 'US', 'united states': 'US',
  canadian: 'CA', canada: 'CA',
  singaporean: 'SG', singapore: 'SG',
  'hong kong': 'HK',
  japanese: 'JP', japan: 'JP',
  korean: 'KR', 'south korea': 'KR',
  irish: 'IE', ireland: 'IE',
  'south african': 'ZA', 'south africa': 'ZA',
  vietnamese: 'VN', vietnam: 'VN',
  thai: 'TH', thailand: 'TH',
  german: 'DE', germany: 'DE',
  french: 'FR', france: 'FR',
  dutch: 'NL', netherlands: 'NL',
  swiss: 'CH', switzerland: 'CH',
  swedish: 'SE', sweden: 'SE',
  malaysian: 'MY', malaysia: 'MY',
};

/** Normalize nationality text into a CHAR(2) ISO-3166 alpha-2 code (or null). */
export function toIsoCountryCode(raw?: string | null): string | null {
  const clean = (raw || '').trim();
  if (!clean) return null;
  if (/^[A-Za-z]{2}$/.test(clean)) return clean.toUpperCase();
  const lower = clean.toLowerCase();
  if (NATIONALITY_ISO_MAP[lower]) return NATIONALITY_ISO_MAP[lower];
  for (const [key, code] of Object.entries(NATIONALITY_ISO_MAP)) {
    if (lower.includes(key)) return code;
  }
  return null;
}

export interface LeadScoreInput {
  inquiryType: 'quote' | 'guide' | 'general' | 'tournament';
  isB2BTradeHold?: boolean;
  groupSize?: number | string | null;
  hotelTier?: string | null;
  nationalityIso?: string | null;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
  utmSource?: string | null;
  refCode?: string | null;
  dwellSeconds?: number | null;
}

/**
 * Deterministic 1..100 lead scoring engine for web_inquiries.lead_score.
 * Prioritizes multi-flight groups (8-16+ golfers), 5-star/villa tiers, core
 * AU/NZ/SG/GB/US markets, AI-search referrals (ChatGPT/Perplexity/Claude),
 * and B2B wholesale holds so high-LTV enquiries never save with score 0.
 */
export function computeLeadScore(input: LeadScoreInput): number {
  let score = 0;

  // 1. Base intent weight
  if (input.isB2BTradeHold) {
    score += 35;
  } else if (input.inquiryType === 'quote') {
    score += 25;
  } else if (input.inquiryType === 'tournament') {
    score += 22;
  } else if (input.inquiryType === 'general') {
    score += 15;
  } else {
    score += 12; // guide download
  }

  // 2. Group size weight (largest GMV multiplier)
  const pax = input.groupSize !== undefined && input.groupSize !== null
    ? parseGroupSizeInt(input.groupSize, 1)
    : 1;
  if (pax >= 16) score += 30;
  else if (pax >= 12) score += 25;
  else if (pax >= 8) score += 18;
  else if (pax >= 4) score += 10;
  else if (pax >= 2) score += 5;

  // 3. Accommodation / budget tier weight
  const tier = (input.hotelTier || '').toLowerCase();
  if (/villa|5-star|luxury|aman|four seasons|capella|ultra/i.test(tier)) {
    score += 15;
  } else if (/boutique|heritage/i.test(tier)) {
    score += 10;
  } else if (/4-star|premium/i.test(tier)) {
    score += 6;
  }

  // 4. Core source market weight (AU, NZ, SG, GB, US, HK, CA)
  const iso = (input.nationalityIso || '').toUpperCase();
  const phoneStr = (input.phone || '').trim();
  const emailStr = (input.email || '').toLowerCase();
  if (
    ['AU', 'NZ', 'SG', 'GB', 'US', 'CA', 'HK', 'IE'].includes(iso) ||
    /^\+(?:61|64|65|44|1|852)\b/.test(phoneStr) ||
    /\.(?:com\.au|co\.nz|com\.sg|co\.uk)$/.test(emailStr)
  ) {
    score += 10;
  }

  // 5. Contact & brief completeness
  if (phoneStr.replace(/[^0-9]/g, '').length >= 7) {
    score += 8;
  }
  const cleanMsg = (input.message || '').trim();
  if (cleanMsg.length >= 25 && cleanMsg !== 'Guide Request') {
    score += 7;
  }

  // 6. High-converting attribution (AI engines, Trade Partner ref, or 60s+ engagement)
  const src = `${input.utmSource || ''} ${cleanMsg}`.toLowerCase();
  if (
    Boolean(input.refCode) ||
    /chatgpt|openai|perplexity|claude|gemini|copilot|bing/i.test(src) ||
    (typeof input.dwellSeconds === 'number' && input.dwellSeconds >= 60)
  ) {
    score += 10;
  }

  return Math.min(100, Math.max(1, Math.round(score)));
}

// ─────────────────────────────────────────────────────────────
// Current policy version — bump on every Privacy Policy update
// Format: "vMAJOR.MINOR-REGULATION-YEAR"
// ─────────────────────────────────────────────────────────────
export const CURRENT_POLICY_VERSION = 'v1.0-PDPL-2026';
