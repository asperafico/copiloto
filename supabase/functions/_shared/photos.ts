export type PhotoTarget = { kind: 'google' | 'wiki'; url: string };

const GOOGLE_REF = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;
const WIKI_REF = /^([a-z]{2,3}(?:-[a-z]+)?):(.+)$/;

/** Validates the query and builds the upstream URL (no key included). */
export function photoTarget(params: URLSearchParams): PhotoTarget | null {
  const width = Math.min(1200, Math.max(120, Number(params.get('w')) || 640));
  const ref = params.get('ref');
  if (ref) {
    if (!GOOGLE_REF.test(ref)) return null;
    return {
      kind: 'google',
      url: `https://places.googleapis.com/v1/${ref}/media?maxWidthPx=${width}&skipHttpRedirect=true`,
    };
  }
  const wiki = params.get('wiki');
  if (wiki) {
    const m = WIKI_REF.exec(wiki);
    if (!m || !m[1] || !m[2]) return null;
    const title = encodeURIComponent(m[2].replace(/ /g, '_'));
    return { kind: 'wiki', url: `https://${m[1]}.wikipedia.org/api/rest_v1/page/summary/${title}` };
  }
  return null;
}
