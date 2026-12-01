import { NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabase';
import { sendDualNotification, emailTemplate } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

async function alertKeepaliveFailure(reason: string, checkedAt: string) {
  try {
    const html = emailTemplate('ALERT: Supabase Keepalive Failed', {
      'Status': 'UNREACHABLE / ERROR',
      'Reason': reason,
      'Checked At (UTC)': checkedAt,
      'Action Required': 'Open Supabase Dashboard (project fmbkszbjtoqmswaxvbqa) and verify the database is active and not paused.',
    });
    await sendDualNotification('⚠️ AGS Alert: Supabase Keepalive Check Failed', html);
  } catch (mailErr) {
    console.error('[supabase-keepalive] Alert email also failed:', mailErr);
  }
}

/**
 * Automated daily Vercel Cron keepalive (03:00 UTC every day).
 * NOTE: vercel.json MUST point to "/api/cron/supabase-keepalive/" (with trailing slash)
 * because next.config.ts enforces trailingSlash: true and Vercel Cron does not follow 308 redirects.
 * Executes a real lightweight SQL SELECT (`SELECT id FROM web_inquiries LIMIT 1`) — not a HEAD request —
 * so Supabase's PostgreSQL inactivity monitor reliably records database activity and never auto-pauses.
 * Sends an email alert if Supabase ever errors or becomes unreachable.
 * Never returns any PII.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const checkedAt = new Date().toISOString();

  try {
    const db = getSupabaseServerClient();
    const { data, error } = await db
      .from('web_inquiries')
      .select('id')
      .limit(1);

    if (error) {
      console.error('[supabase-keepalive] Query error:', error);
      await alertKeepaliveFailure(error.message, checkedAt);
      return NextResponse.json(
        { success: false, supabase: 'error', error: error.message, checked_at: checkedAt },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { success: true, supabase: 'alive', rows_checked: Array.isArray(data) ? data.length : 0, checked_at: checkedAt },
      { status: 200 }
    );
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error('[supabase-keepalive] Unreachable:', err);
    await alertKeepaliveFailure(reason, checkedAt);
    return NextResponse.json(
      { success: false, supabase: 'unreachable', error: reason, checked_at: checkedAt },
      { status: 503 }
    );
  }
}
