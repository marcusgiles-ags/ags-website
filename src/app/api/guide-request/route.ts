import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  getSupabaseServerClient,
  safeIpHash,
  computeLeadScore,
  type DbBehavioralEvtInsert,
} from '@/lib/supabase';

const schema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = schema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    }

    const { email } = result.data;
    const rawIp  = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const ipHash = safeIpHash(rawIp);
    const referer = (request.headers.get('referer') || '').slice(0, 500) || null;

    const db = getSupabaseServerClient();

    const guideReqMsg = referer ? `Guide Request | Source: ${referer}` : 'Guide Request';
    const leadScore = computeLeadScore({
      inquiryType: 'guide',
      email,
      message: guideReqMsg,
      utmSource: referer,
    });

    // Store as a 'guide' inquiry with minimal data (email-only capture)
    let dbPersisted = false;
    let leadId: number | null = null;
    try {
      const { data, error } = await db
        .from('web_inquiries')
        .insert({
          name:            'Guide Request',
          email:           email.trim().slice(0, 254),
          message:         guideReqMsg,
          inquiry_type:    'guide',
          privacy_consent: true,
          ip_hash:         ipHash,
          lead_score:      leadScore,
        })
        .select('id')
        .single();
      if (error) throw error;
      leadId = data?.id ?? null;
      dbPersisted = leadId !== null;
    } catch (dbErr) {
      console.error('[guide-request] CRITICAL Supabase insert failed:', dbErr);
    }

    // Log behavioral event
    try {
      const evtRow: DbBehavioralEvtInsert = {
        session_id:  ipHash,
        event_type:  'guide_download',
        entity_type: 'general',
        entity_slug: 'ags-guide-2026',
        lead_id:     leadId,
        referrer:    referer,
      };
      await db.from('behavioral_events').insert(evtRow);
    } catch { /* non-critical */ }

    return NextResponse.json({
      success: true,
      db_persisted: dbPersisted,
      message: 'Guide request captured',
      downloadUrl: '/downloads/ags-guide-2026.html',
    });
  } catch (error) {
    console.error('[guide-request]', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
