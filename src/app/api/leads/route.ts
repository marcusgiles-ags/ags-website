import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSupabaseServerClient,
  safeIpHash,
  parseGroupSizeInt,
  parseTravelDateIso,
  toIsoCountryCode,
  computeLeadScore,
  CURRENT_POLICY_VERSION,
  type DbConsentLogInsert,
  type DbBehavioralEvtInsert,
} from '@/lib/supabase';
import { sendDualNotification, emailTemplate } from '@/lib/mailer';

const LeadSchema = z.object({
  name:               z.string().min(2),
  email:              z.string().email(),
  phonePrefix:        z.string().default('+61'),
  phone:              z.string().default(''),
  nationality:        z.string().optional(),
  destination:        z.string().optional(),
  groupSize:          z.string().optional(),
  travelMonth:        z.string().optional(),
  travelYear:         z.string().optional(),
  hotelTier:          z.string().optional(),
  handicap:           z.string().optional(),
  message:            z.string().optional(),
  referralCode:       z.string().optional(),
  privacy_consent:    z.boolean(),
  marketing_consent:  z.boolean().default(false),
  metadata: z.object({
    lead_source:        z.string().optional(),
    landing_page:       z.string().optional(),
    first_landing_page: z.string().optional(),
    device_type:        z.string().optional(),
    browser:            z.string().optional(),
    package_title:      z.string().optional(),
    utm_source:         z.string().optional(),
    utm_medium:         z.string().optional(),
    utm_campaign:       z.string().optional(),
    utm_content:        z.string().optional(),
    ref:                z.string().optional(),
  }).optional(),
  telemetry: z.any().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const d = LeadSchema.parse(body);

    if (!d.privacy_consent) {
      return NextResponse.json({ error: 'Privacy consent required' }, { status: 400 });
    }

    const rawIp  = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ipHash = safeIpHash(rawIp);
    const userAgent = (request.headers.get('user-agent') || '').slice(0, 500) || null;
    const trimmedPhone = (d.phone || '').trim();
    const phone = trimmedPhone ? `${d.phonePrefix} ${trimmedPhone}`.trim() : '';
    const travelDate = `${d.travelMonth || ''} ${d.travelYear || ''}`.trim();

    const refCode = (d.referralCode || d.metadata?.ref || '').trim().toUpperCase();
    const utmSource = d.metadata?.utm_source?.trim() || d.metadata?.lead_source || null;
    const utmMedium = d.metadata?.utm_medium?.trim() || d.metadata?.device_type || null;
    const utmCampaign = d.metadata?.utm_campaign?.trim() || null;
    const firstLanding = d.metadata?.first_landing_page?.trim() || '';
    const sourceUrl = (d.metadata?.landing_page || firstLanding || '').slice(0, 500);

    const baseMessage = (d.message || '').trim();
    const taggedMessage =
      refCode && !baseMessage.toUpperCase().includes(refCode)
        ? `[Partner Ref: ${refCode}] ${baseMessage}`.trim()
        : baseMessage || null;

    // Extract visitor browsing journey from ags_telemetry (if present)
    const rawTelemetry = d.telemetry && typeof d.telemetry === 'object' ? d.telemetry as {
      pagesVisited?: unknown;
      articlesRead?: unknown;
      sessionStart?: unknown;
    } : null;
    const pagesVisited = Array.isArray(rawTelemetry?.pagesVisited)
      ? rawTelemetry.pagesVisited.filter((x): x is string => typeof x === 'string').slice(-15)
      : [];
    const articlesRead = Array.isArray(rawTelemetry?.articlesRead)
      ? rawTelemetry.articlesRead.filter((x): x is string => typeof x === 'string').slice(-15)
      : [];
    const sessionSeconds =
      typeof rawTelemetry?.sessionStart === 'number' && rawTelemetry.sessionStart > 0
        ? Math.max(0, Math.round((Date.now() - rawTelemetry.sessionStart) / 1000))
        : null;
    const formattedDuration =
      sessionSeconds !== null
        ? sessionSeconds >= 60
          ? `${Math.floor(sessionSeconds / 60)}m ${sessionSeconds % 60}s`
          : `${sessionSeconds}s`
        : '—';

    const isB2BTradeHold =
      Boolean(taggedMessage && taggedMessage.includes('[B2B WHOLESALE HOLD REQUEST]')) ||
      Boolean(d.metadata?.package_title && d.metadata.package_title.startsWith('[B2B]'));

    // Preserve rich context (source URL, travel window, journey) inside message text
    const contextNotes = [
      travelDate ? `Travel Window: ${travelDate}` : null,
      d.handicap ? `Handicap: ${d.handicap}` : null,
      sourceUrl ? `Source: ${sourceUrl}` : null,
      pagesVisited.length > 0 ? `Journey (${formattedDuration}): ${pagesVisited.join(' -> ')}` : null,
    ].filter(Boolean);
    const dbMessage = [taggedMessage, contextNotes.length > 0 ? `[Meta] ${contextNotes.join(' | ')}` : null]
      .filter(Boolean)
      .join('\n') || null;

    const parsedGroupSize = parseGroupSizeInt(d.groupSize, 4);
    const nationalityIso = toIsoCountryCode(d.nationality);
    const leadScore = computeLeadScore({
      inquiryType: 'quote',
      isB2BTradeHold,
      groupSize: parsedGroupSize,
      hotelTier: d.hotelTier,
      nationalityIso,
      phone,
      email: d.email,
      message: dbMessage,
      utmSource,
      refCode,
      dwellSeconds: sessionSeconds,
    });

    // ── 1. Insert lead into web_inquiries (exact live Postgres schema) ──
    let db: ReturnType<typeof getSupabaseServerClient> | null = null;
    let leadId: number | null = null;
    let dbPersisted = false;
    let dbErrorDetail = '';
    try {
      db = getSupabaseServerClient();
      const { data, error } = await db
        .from('web_inquiries')
        .insert({
          name:            d.name.trim().slice(0, 150),
          email:           d.email.trim().slice(0, 254),
          phone:           phone ? phone.slice(0, 30) : null,
          nationality:     nationalityIso,
          destination:     d.destination ? d.destination.trim().slice(0, 100) : null,
          group_size:      parsedGroupSize,
          travel_date:     parseTravelDateIso(d.travelMonth, d.travelYear),
          hotel_tier:      d.hotelTier ? d.hotelTier.trim().slice(0, 50) : null,
          message:         dbMessage,
          inquiry_type:    'quote',
          privacy_consent: true,
          ip_hash:         ipHash,
          lead_score:      leadScore,
        })
        .select('id')
        .single();

      if (error) throw error;
      leadId = data?.id ?? null;
      dbPersisted = leadId !== null;
    } catch (dbErr: unknown) {
      const errObj = dbErr as { code?: string; message?: string };
      dbErrorDetail = [errObj?.code, errObj?.message].filter(Boolean).join(': ') || String(dbErr);
      console.error('[leads] CRITICAL Supabase insert failed:', dbErr);
    }

    // ── 2. Log consent (live CHECK allows 'privacy_policy' | 'marketing') ──
    try {
      if (db) {
        const sourceForm = isB2BTradeHold ? 'trade-hold-form' : 'quote-form';
        const consentRows: DbConsentLogInsert[] = [
          {
            lead_id:        leadId,
            email:          d.email.trim().slice(0, 254),
            consent_type:   'privacy_policy',
            consent_given:  true,
            policy_version: CURRENT_POLICY_VERSION,
            ip_hash:        ipHash,
            user_agent:     userAgent,
            source_form:    sourceForm,
          },
        ];
        if (d.marketing_consent) {
          consentRows.push({
            lead_id:        leadId,
            email:          d.email.trim().slice(0, 254),
            consent_type:   'marketing',
            consent_given:  true,
            policy_version: CURRENT_POLICY_VERSION,
            ip_hash:        ipHash,
            user_agent:     userAgent,
            source_form:    sourceForm,
          });
        }
        const { error: consentErr } = await db.from('consent_logs').insert(consentRows);
        if (consentErr) console.warn('[leads] Consent log insert error:', consentErr);
      }
    } catch (consentErr) {
      console.warn('[leads] Consent log failed:', consentErr);
    }

    // ── 3. Log behavioral event ────────────────────────────────────
    try {
      if (db && leadId) {
        const evtRow: DbBehavioralEvtInsert = {
          session_id:    ipHash,
          event_type:    'form_start',
          entity_type:   'general',
          entity_slug:   (refCode ? `quote-form:${refCode.toLowerCase()}` : 'quote-form').slice(0, 200),
          dwell_seconds: sessionSeconds !== null ? Math.min(32767, sessionSeconds) : 0,
          lead_id:       leadId,
          utm_source:    utmSource ? utmSource.slice(0, 100) : null,
          utm_medium:    utmMedium ? utmMedium.slice(0, 100) : null,
          utm_campaign:  utmCampaign ? utmCampaign.slice(0, 100) : null,
          referrer:      (firstLanding || sourceUrl || '').slice(0, 500) || null,
        };
        const { error: evtErr } = await db.from('behavioral_events').insert(evtRow);
        if (evtErr) console.warn('[leads] Behavioral event insert error:', evtErr);
      }
    } catch { /* non-critical */ }

    // ── 4. Send dual notification email ────────────────────────────
    let emailSent = false;
    try {
      const campaignLabel = [
        d.metadata?.utm_source,
        d.metadata?.utm_medium,
        d.metadata?.utm_campaign,
      ]
        .filter(Boolean)
        .join(' / ');

      const html = emailTemplate(
        isB2BTradeHold ? 'New B2B Wholesale Hold Request' : 'New Consultation Enquiry',
        {
          'Name':              d.name,
          'Email':             d.email,
          'Phone':             phone || '—',
          'Nationality':       d.nationality || '—',
          'Destination':       d.destination || '—',
          'Group Size':        d.groupSize   || '—',
          'Travel Date':       travelDate    || '—',
          'Hotel Tier':        d.hotelTier   || '—',
          'Handicap':          d.handicap    || '—',
          'Partner / Ref Code': refCode      || '—',
          'Campaign (UTM)':    campaignLabel || '—',
          'Message':           taggedMessage || '—',
          'Browsing Journey':  pagesVisited.length > 0 ? pagesVisited.join(' -> ') : '—',
          'Articles Read':     articlesRead.length > 0 ? articlesRead.join(', ') : '—',
          'Time on Site':      formattedDuration,
          'Marketing':         d.marketing_consent ? '✅ Opted In' : 'No',
          'First Landing':     firstLanding  || '—',
          'Source':            sourceUrl,
          'Lead Score':        `${leadScore} / 100${leadScore >= 80 ? ' (🔥 VIP Priority)' : leadScore >= 55 ? ' (Qualified)' : ''}`,
          'Lead ID':           String(leadId ?? 'DB_OFFLINE'),
          'DB Persisted':      dbPersisted ? 'Yes' : `NO — CHECK SUPABASE (${dbErrorDetail || 'unknown error'})`,
        }
      );
      const subjectSuffix = refCode ? ` [Ref: ${refCode}]` : '';
      const emailSubject = isB2BTradeHold
        ? `🤝 [B2B WHOLESALE HOLD REQUEST] ${d.name}${subjectSuffix}`
        : `🏌️ New AGS Enquiry — Consultation Request${subjectSuffix}`;
      await sendDualNotification(emailSubject, html);
      emailSent = true;
    } catch (mailErr) {
      console.error('[leads] CRITICAL Email failed:', mailErr);
    }

    if (!dbPersisted && !emailSent) {
      return NextResponse.json(
        {
          error: 'We could not deliver your inquiry right now. Please message us directly on WhatsApp (+84 935 601 099) or email concierge@asiagolfspecialists.com.',
          db_persisted: false,
          email_sent: false,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { success: true, lead_id: leadId, db_persisted: dbPersisted, email_sent: emailSent },
      { status: 200 }
    );

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation failed', details: (error as any).errors }, { status: 400 });
    }
    console.error('[leads]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
