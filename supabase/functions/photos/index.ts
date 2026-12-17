// Edge Function `photos`: redirects to a place photo without exposing keys.
//   ?ref=places/<id>/photos/<photo>   Google Places photo
//   ?wiki=<lang>:<Title>              Wikipedia page thumbnail (free)

import { corsHeaders, errorResponse } from '../_shared/http.ts';
import { photoTarget } from '../_shared/photos.ts';

const redirect = (location: string): Response =>
  new Response(null, {
    status: 302,
    headers: { ...corsHeaders, Location: location, 'Cache-Control': 'public, max-age=86400' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return errorResponse('Method not allowed', 405);

  const target = photoTarget(new URL(req.url).searchParams);
  if (!target) return errorResponse('Invalid photo reference', 400);

  try {
    if (target.kind === 'google') {
      const key = Deno.env.get('GOOGLE_PLACES_API_KEY');
      if (!key) return errorResponse('Photos not configured', 503);
      const res = await fetch(target.url, { headers: { 'X-Goog-Api-Key': key } });
      if (!res.ok) return errorResponse('Photo not found', 404);
      const body = (await res.json()) as { photoUri?: string };
      return body.photoUri ? redirect(body.photoUri) : errorResponse('Photo not found', 404);
    }
    const res = await fetch(target.url, {
      headers: { 'User-Agent': 'CopilotoViagem/0.1 (travel guide app)' },
    });
    if (!res.ok) return errorResponse('Photo not found', 404);
    const body = (await res.json()) as { thumbnail?: { source?: string } };
    return body.thumbnail?.source
      ? redirect(body.thumbnail.source)
      : errorResponse('Photo not found', 404);
  } catch (error) {
    console.error(error);
    return errorResponse('Photo unavailable', 502);
  }
});
