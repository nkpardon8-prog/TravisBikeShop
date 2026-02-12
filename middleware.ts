import { NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value
  const { pathname } = request.nextUrl

  // Public routes that don't require auth
  const publicRoutes = ['/login', '/api/auth/pin-login', '/api/auth/session', '/api/employees']
  const isPublic = publicRoutes.some(route => pathname.startsWith(route))
  const isApi = pathname.startsWith('/api/')

  // No token and not a public route → redirect to login
  if (!token && !isPublic && !isApi) {
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  // Has token and trying to visit login → redirect to dashboard
  if (token && pathname === '/login') {
    const homeUrl = new URL('/calendar', request.url)
    return NextResponse.redirect(homeUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/admin/schema).*)'],
}
