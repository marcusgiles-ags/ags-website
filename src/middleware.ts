import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const BRAND_GUIDELINES_KEY = 'ags2026';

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
      return NextResponse.redirect(`${targetOrigin}${canonicalPath}${search}`, 308);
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
    '/((?!api|_next/static|_next/image|images/|favicon.ico|robots.txt|sitemap.xml|llms.txt|llms-full.txt).*)',
  ],
};
