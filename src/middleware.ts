import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const BRAND_GUIDELINES_KEY = 'ags2026';

// Held-back Australian competitor comparison drafts: serve explicit 410 Gone + X-Robots-Tag
// so Google purges stale previously-indexed URLs (e.g. golfing-getaways, golf-explorer) rapidly.
const HELD_BACK_DRAFT_RE =
  /^\/(?:blog\/asia-golf-specialists-vs-|compare\/)(?:ata-holidays|golf-explorer|golfing-getaways|the-golf-travel-agency)\/?$/i;

// Clean dark-social / bio vanity slugs -> 1-hop UTM-tagged homepage redirect
const SOCIAL_VANITY_DESTINATIONS: Record<string, string> = {
  '/ig': '/?utm_source=instagram&utm_medium=social&utm_campaign=ig_bio_2027',
  '/fb': '/?utm_source=facebook&utm_medium=social&utm_campaign=fb_page_2027',
  '/linkedin': '/?utm_source=linkedin&utm_medium=social&utm_campaign=marcus_linkedin_2027',
  '/ausgolf': '/?utm_source=reddit_ausgolf&utm_medium=social&utm_campaign=ausgolf_community_2027',
};

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawHost = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .split(',')[0]
    .trim()
    .split(':')[0]
    .toLowerCase();

  // 1. Protect the internal proposals portal dashboard
  if (pathname.startsWith('/proposals/portal-')) {
    const basicAuth = request.headers.get('authorization');

    if (basicAuth) {
      const authValue = basicAuth.split(' ')[1];
      const [user, pwd] = atob(authValue).split(':');

      if (user === 'ags' && pwd === 'ags2026') {
        return NextResponse.next();
      }
    }

    return new NextResponse('Authentication required to view proposals dashboard.', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Secure Area"',
      },
    });
  }

  // 1b. Return explicit HTTP 410 Gone for unpublished competitor comparison drafts
  if (HELD_BACK_DRAFT_RE.test(pathname)) {
    return new NextResponse('410 Gone — Article unpublished.', {
      status: 410,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  // 1c. Social vanity bio shortlinks (/ig, /fb, /linkedin, /ausgolf)
  const cleanVanityKey = pathname.toLowerCase().replace(/\/$/, '');
  if (SOCIAL_VANITY_DESTINATIONS[cleanVanityKey]) {
    const origin =
      rawHost === 'asiagolfspecialists.com'
        ? 'https://www.asiagolfspecialists.com'
        : request.nextUrl.origin;
    const res = NextResponse.redirect(`${origin}${SOCIAL_VANITY_DESTINATIONS[cleanVanityKey]}`, 307);
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  // 2. Collapse non-www + uppercase + missing-trailing-slash into a single 1-hop 308 redirect
  const isBareProdDomain = rawHost === 'asiagolfspecialists.com';
  const isFileOrInternal =
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/proposals/') ||
    /\.[a-zA-Z0-9]{2,5}$/.test(pathname);

  if (!isFileOrInternal) {
    const lowerPath = pathname.toLowerCase();
    const canonicalPath = lowerPath.endsWith('/') ? lowerPath : `${lowerPath}/`;

    if (isBareProdDomain || canonicalPath !== pathname) {
      const targetOrigin = isBareProdDomain
        ? 'https://www.asiagolfspecialists.com'
        : request.nextUrl.origin;
      const res = NextResponse.redirect(`${targetOrigin}${canonicalPath}${search}`, 308);
      res.headers.set('Link', `<https://www.asiagolfspecialists.com${canonicalPath}>; rel="canonical"`);
      return res;
    }
  } else if (isBareProdDomain && !pathname.startsWith('/api')) {
    return NextResponse.redirect(
      `https://www.asiagolfspecialists.com${pathname}${search}`,
      308
    );
  }

  // 3. Brand Guidelines: token-gated access (/brand-guidelines/?key=ags2026)
  if (pathname.startsWith('/brand-guidelines')) {
    const key = request.nextUrl.searchParams.get('key');
    const referer = request.headers.get('referer') || '';
    const isSubResource = /\.(png|webp|jpg|jpeg|svg|css|js|woff2?|ttf|ico)$/i.test(pathname);

    if (isSubResource && referer.includes(`key=${BRAND_GUIDELINES_KEY}`)) {
      const response = NextResponse.next();
      response.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return response;
    }

    if (key !== BRAND_GUIDELINES_KEY) {
      return new NextResponse('403 — Access Denied', {
        status: 403,
        headers: {
          'Content-Type': 'text/plain',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }

    const response = NextResponse.next();
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|images/|favicon.ico).*)',
  ],
};
