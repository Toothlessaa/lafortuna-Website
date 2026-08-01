// Edge Function: notify-admins (FCM HTTP v1)
// Deploy target: Supabase Dashboard -> Edge Functions (paste this file, deploy with
// "Verify JWT" turned OFF). Required secrets:
//   - SERVICE_ROLE_KEY: your project's service_role key (Settings -> API)
//     (custom name — Supabase blocks the reserved "SUPABASE_" prefix and no longer
//     auto-injects SUPABASE_SERVICE_ROLE_KEY into functions)
//   - FCM_SERVICE_ACCOUNT_B64: base64 of the Firebase service account JSON
//     (Firebase Console -> Project settings -> Service accounts -> Generate new private key)
//     Generate the base64 on Windows PowerShell:
//       [Convert]::ToBase64String([IO.File]::ReadAllBytes("path\to\service-account.json"))
// Triggered by the notify_admins_webhook trigger (supabase-notify-trigger.sql) on
// document_requests INSERT:
//   URL: https://<project-ref>.supabase.co/functions/v1/notify-admins
//   Headers: Authorization: Bearer <service role key>
// Sends an FCM HTTP v1 push to every registered admin device.

import { createClient } from 'npm:@supabase/supabase-js@2';

const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const FALLBACK_TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface ServiceAccount {
  client_email: string;
  private_key: string;
  token_uri?: string;
  project_id: string;
}

interface RequestRecord {
  id?: string;
  full_name?: string;
  document_type?: string;
}

let cachedAccessToken = { value: '', expiresAt: 0 };

const jsonHeaders = () => ({ 'Content-Type': 'application/json' });

function toBase64Url(data: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < data.length; i += chunkSize) {
    binary += String.fromCharCode(...data.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToBytes(pem: string): Uint8Array {
  const base64 = pem
    .replace(/\\n/g, '')
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Date.now();
  if (cachedAccessToken.value && cachedAccessToken.expiresAt - now > 60_000) {
    return cachedAccessToken.value;
  }

  const tokenUrl = sa.token_uri || FALLBACK_TOKEN_URL;
  const nowSeconds = Math.floor(now / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claims = {
    iss: sa.client_email,
    scope: FCM_SCOPE,
    aud: tokenUrl,
    iat: nowSeconds,
    exp: nowSeconds + 3600,
  };
  const encoder = new TextEncoder();
  const signingInput = `${toBase64Url(encoder.encode(JSON.stringify(header)))}.${toBase64Url(
    encoder.encode(JSON.stringify(claims)),
  )}`;

  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToBytes(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    encoder.encode(signingInput),
  );
  const jwt = `${signingInput}.${toBase64Url(new Uint8Array(signature))}`;

  const tokenRes = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(jwt)}`,
  });
  if (!tokenRes.ok) {
    throw new Error(`OAuth token request failed: ${tokenRes.status} ${await tokenRes.text()}`);
  }
  const tokenJson = await tokenRes.json();
  if (!tokenJson.access_token) {
    throw new Error('OAuth token request returned no access_token');
  }

  cachedAccessToken = { value: tokenJson.access_token, expiresAt: now + 3600_000 };
  return tokenJson.access_token;
}

function isDeadToken(status: number, message: string): boolean {
  if (status === 404) return true;
  return (
    status === 400 &&
    (message.includes('registration token') || message.includes('SenderId mismatch'))
  );
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: jsonHeaders(),
    });
  }

  const serviceRoleKey =
    Deno.env.get('SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!serviceRoleKey || req.headers.get('Authorization') !== `Bearer ${serviceRoleKey}`) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: jsonHeaders(),
    });
  }

  const encodedServiceAccount = Deno.env.get('FCM_SERVICE_ACCOUNT_B64') ?? '';
  if (!encodedServiceAccount) {
    console.error('FCM_SERVICE_ACCOUNT_B64 secret is not set');
    return new Response(JSON.stringify({ error: 'FCM_SERVICE_ACCOUNT_B64 not configured' }), {
      status: 500,
      headers: jsonHeaders(),
    });
  }

  let serviceAccount: ServiceAccount;
  try {
    serviceAccount = JSON.parse(atob(encodedServiceAccount));
  } catch {
    return new Response(
      JSON.stringify({ error: 'FCM_SERVICE_ACCOUNT_B64 is not a valid base64 service account' }),
      { status: 500, headers: jsonHeaders() },
    );
  }

  let payload: { record?: RequestRecord };
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: jsonHeaders(),
    });
  }

  const record = payload.record ?? {};
  const body =
    record.full_name && record.document_type
      ? `${record.full_name} requested ${record.document_type}`
      : 'A resident submitted a new document request.';

  const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', serviceRoleKey);

  const { data: tokens, error } = await supabase.from('push_tokens').select('token');
  if (error) {
    console.error('Failed to load push tokens', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: jsonHeaders(),
    });
  }

  const allTokens: string[] = (tokens ?? []).map((t) => t.token).filter(Boolean);
  if (allTokens.length === 0) {
    return new Response(JSON.stringify({ success: 0, failed: 0 }), {
      status: 200,
      headers: jsonHeaders(),
    });
  }

  let accessToken: string;
  try {
    accessToken = await getAccessToken(serviceAccount);
  } catch (err) {
    console.error('Failed to mint FCM access token', err);
    return new Response(JSON.stringify({ error: 'Failed to mint FCM access token' }), {
      status: 500,
      headers: jsonHeaders(),
    });
  }

  const sendUrl = `https://fcm.googleapis.com/v1/projects/${serviceAccount.project_id}/messages:send`;
  const message = {
    message: {
      token: '',
      notification: { title: 'New document request', body },
      data: { screen: 'requests', requestId: record.id ?? '' },
      android: { priority: 'high', notification: { channel_id: 'requests' } },
    },
  };

  let success = 0;
  const deadTokens: string[] = [];

  for (const token of allTokens) {
    message.message.token = token;
    try {
      const res = await fetch(sendUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(message),
      });

      if (res.ok) {
        success++;
      } else {
        const errorText = await res.text();
        if (isDeadToken(res.status, errorText)) {
          deadTokens.push(token);
        } else {
          console.error('FCM send failed', res.status, errorText);
        }
      }
    } catch (err) {
      console.error('FCM send threw', err);
    }
  }

  if (deadTokens.length > 0) {
    await supabase.from('push_tokens').delete().in('token', deadTokens);
  }

  return new Response(
    JSON.stringify({ success, failed: allTokens.length - success, removed: deadTokens.length }),
    { status: 200, headers: jsonHeaders() },
  );
});
