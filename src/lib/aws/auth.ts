import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { AstroCookies } from 'astro';
import { awsConfig, isCognitoConfigured } from './config';

export const SESSION_COOKIE = 'awssbg_admin_id_token';

let cognitoClient: CognitoIdentityProviderClient | null = null;
let verifier: ReturnType<typeof CognitoJwtVerifier.create> | null = null;

function getCognitoClient(): CognitoIdentityProviderClient {
  if (!cognitoClient) {
    cognitoClient = new CognitoIdentityProviderClient({ region: awsConfig.region });
  }
  return cognitoClient;
}

function getVerifier() {
  if (!verifier) {
    verifier = CognitoJwtVerifier.create({
      userPoolId: awsConfig.cognitoUserPoolId,
      tokenUse: 'id',
      clientId: awsConfig.cognitoClientId,
    });
  }
  return verifier;
}

export interface AdminUser {
  email: string;
  name?: string;
  sub: string;
}

export type LoginResult =
  | { status: 'OK'; idToken: string; expiresIn: number }
  | { status: 'NEW_PASSWORD_REQUIRED'; session: string; email: string };

export async function loginWithCognito(email: string, password: string): Promise<LoginResult> {
  if (!isCognitoConfigured()) {
    throw new Error('Amazon Cognito is not configured (set COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID).');
  }

  const res = await getCognitoClient().send(
    new InitiateAuthCommand({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: awsConfig.cognitoClientId,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    }),
  );

  if (res.ChallengeName === 'NEW_PASSWORD_REQUIRED' && res.Session) {
    return { status: 'NEW_PASSWORD_REQUIRED', session: res.Session, email };
  }

  const idToken = res.AuthenticationResult?.IdToken;
  if (!idToken) {
    throw new Error('Authentication failed.');
  }

  return {
    status: 'OK',
    idToken,
    expiresIn: res.AuthenticationResult?.ExpiresIn ?? 3600 * 12,
  };
}

export async function completeNewPasswordChallenge(
  email: string,
  newPassword: string,
  session: string,
): Promise<{ idToken: string; expiresIn: number }> {
  if (!isCognitoConfigured()) {
    throw new Error('Amazon Cognito is not configured.');
  }

  const res = await getCognitoClient().send(
    new RespondToAuthChallengeCommand({
      ClientId: awsConfig.cognitoClientId,
      ChallengeName: 'NEW_PASSWORD_REQUIRED',
      Session: session,
      ChallengeResponses: {
        USERNAME: email,
        NEW_PASSWORD: newPassword,
      },
    }),
  );

  const idToken = res.AuthenticationResult?.IdToken;
  if (!idToken) {
    throw new Error('Password update failed.');
  }

  return {
    idToken,
    expiresIn: res.AuthenticationResult?.ExpiresIn ?? 3600 * 12,
  };
}

export function setSessionCookie(cookies: AstroCookies, idToken: string, maxAgeSeconds: number, isHttps: boolean) {
  cookies.set(SESSION_COOKIE, idToken, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(cookies: AstroCookies) {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

export async function getAdminFromCookies(cookies: AstroCookies): Promise<AdminUser | null> {
  if (!isCognitoConfigured()) return null;
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const payload = await getVerifier().verify(token);
    return {
      sub: String(payload.sub),
      email: String(payload.email ?? ''),
      name: payload.name ? String(payload.name) : undefined,
    };
  } catch {
    return null;
  }
}
