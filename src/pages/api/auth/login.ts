import type { APIRoute } from 'astro';
import {
  completeNewPasswordChallenge,
  loginWithCognito,
  setSessionCookie,
} from '../../../lib/aws/auth';

export const POST: APIRoute = async ({ request, cookies, url }) => {
  try {
    const body = await request.json();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const newPassword = body.newPassword ? String(body.newPassword) : '';
    const session = body.session ? String(body.session) : '';

    if (!email) {
      return Response.json({ error: 'Email is required.' }, { status: 400 });
    }

    const isHttps = url.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

    // Completing first-time temporary password challenge
    if (session && newPassword) {
      const result = await completeNewPasswordChallenge(email, newPassword, session);
      setSessionCookie(cookies, result.idToken, result.expiresIn, isHttps);
      return Response.json({ status: 'OK' });
    }

    if (!password) {
      return Response.json({ error: 'Password is required.' }, { status: 400 });
    }

    const result = await loginWithCognito(email, password);
    if (result.status === 'NEW_PASSWORD_REQUIRED') {
      return Response.json({
        status: 'NEW_PASSWORD_REQUIRED',
        session: result.session,
        email: result.email,
      });
    }

    setSessionCookie(cookies, result.idToken, result.expiresIn, isHttps);
    return Response.json({ status: 'OK' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed.';
    return Response.json({ error: message }, { status: 401 });
  }
};
