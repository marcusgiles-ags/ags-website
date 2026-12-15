-- ============================================================
-- AGS Historical Lead Score Backfill (1..100 SMALLINT)
-- Mirrors computeLeadScore() in src/lib/supabase.ts
-- Safe & idempotent: updates rows where lead_score IS NULL OR lead_score = 0
-- ============================================================

UPDATE public.web_inquiries
SET lead_score = LEAST(100, GREATEST(1,
  -- 1. Base intent weight
  CASE
    WHEN COALESCE(message, '') ILIKE '%[B2B WHOLESALE HOLD REQUEST]%' THEN 35
    WHEN inquiry_type = 'quote' THEN 25
    WHEN inquiry_type = 'tournament' THEN 22
    WHEN inquiry_type = 'general' THEN 15
    ELSE 12
  END
  +
  -- 2. Group size weight
  CASE
    WHEN COALESCE(group_size, 1) >= 16 THEN 30
    WHEN COALESCE(group_size, 1) >= 12 THEN 25
    WHEN COALESCE(group_size, 1) >= 8  THEN 18
    WHEN COALESCE(group_size, 1) >= 4  THEN 10
    WHEN COALESCE(group_size, 1) >= 2  THEN 5
    ELSE 0
  END
  +
  -- 3. Stay tier weight
  CASE
    WHEN COALESCE(hotel_tier, '') ~* '(villa|5-star|luxury|aman|four seasons|capella|ultra)' THEN 15
    WHEN COALESCE(hotel_tier, '') ~* '(boutique|heritage)' THEN 10
    WHEN COALESCE(hotel_tier, '') ~* '(4-star|premium)' THEN 6
    ELSE 0
  END
  +
  -- 4. Core market weight (AU, NZ, SG, GB, US, CA, HK, IE)
  CASE
    WHEN UPPER(COALESCE(nationality, '')) IN ('AU', 'NZ', 'SG', 'GB', 'US', 'CA', 'HK', 'IE')
      OR COALESCE(phone, '') ~ '^\+(61|64|65|44|1|852)'
      OR COALESCE(email, '') ~* '\.(com\.au|co\.nz|com\.sg|co\.uk)$'
    THEN 10
    ELSE 0
  END
  +
  -- 5. Phone + message completeness
  CASE WHEN LENGTH(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g')) >= 7 THEN 8 ELSE 0 END
  +
  CASE WHEN LENGTH(TRIM(COALESCE(message, ''))) >= 25 AND TRIM(COALESCE(message, '')) <> 'Guide Request' THEN 7 ELSE 0 END
  +
  -- 6. AI search / partner referral / multi-page journey attribution
  CASE
    WHEN COALESCE(message, '') ~* '(chatgpt|openai|perplexity|claude|gemini|copilot|bing|\[Partner Ref:|Journey \([1-9][0-9]*m)'
    THEN 10
    ELSE 0
  END
))
WHERE lead_score IS NULL OR lead_score = 0;
