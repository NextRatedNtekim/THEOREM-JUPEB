// Supabase Edge Function: get-upload-url
//
// Called by the admin web app before uploading a file. Verifies the
// caller is a real, authenticated admin (checked against the
// `profiles.is_admin` flag — never trust a client-sent "I'm an admin"
// claim), then returns a short-lived presigned PUT URL for Cloudflare
// R2. The admin app uploads the file bytes directly to that URL —
// this function's own request body stays tiny, and the R2 secret
// access key never leaves this function.
//
// Deploy with: supabase functions deploy get-upload-url
// Required secrets (supabase secrets set ...):
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME
// (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are already provided
// automatically to every Edge Function — no need to set those.)

import { createClient } from 'npm:@supabase/supabase-js@2';
import { S3Client, PutObjectCommand } from 'npm:@aws-sdk/client-s3@3';
import { getSignedUrl } from 'npm:@aws-sdk/s3-request-presigner@3';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS_HEADERS });

  try {
    // 1. Identify the caller from their own JWT (the client sends its
    // normal Supabase session token in the Authorization header).
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header.' }, 401);
    }

    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = authHeader.replace('Bearer ', '');
    const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
    if (userError || !userData.user) {
      return jsonResponse({ error: 'Invalid or expired session.' }, 401);
    }

    // 2. Check the real is_admin flag in the database — never trust
    // anything the client itself claims about its own permissions.
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userData.user.id)
      .single();
    if (profileError || !profile?.is_admin) {
      return jsonResponse({ error: 'Admin access required.' }, 403);
    }

    // 3. Validate the upload request itself.
    const body = await req.json().catch(() => null);
    const fileName: string | undefined = body?.fileName;
    const mimeType: string | undefined = body?.mimeType;
    if (!fileName || !mimeType) {
      return jsonResponse({ error: 'fileName and mimeType are required.' }, 400);
    }
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      return jsonResponse({ error: `Unsupported file type: ${mimeType}` }, 400);
    }

    // 4. Generate the presigned R2 PUT URL. R2 is S3-compatible, so
    // the standard AWS SDK works against it with a custom endpoint.
    const accountId = Deno.env.get('R2_ACCOUNT_ID')!;
    const bucketName = Deno.env.get('R2_BUCKET_NAME')!;
    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: Deno.env.get('R2_ACCESS_KEY_ID')!,
        secretAccessKey: Deno.env.get('R2_SECRET_ACCESS_KEY')!,
      },
    });

    // Namespaced by date + a random id so two admins uploading a file
    // with the same name on the same day never collide.
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileKey = `documents/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safeName}`;

    const command = new PutObjectCommand({ Bucket: bucketName, Key: fileKey, ContentType: mimeType });
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 }); // 5 minutes

    return jsonResponse({ uploadUrl, fileKey });
  } catch (err) {
    console.error('get-upload-url error:', err);
    return jsonResponse({ error: 'Could not generate upload URL.' }, 500);
  }
});

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
