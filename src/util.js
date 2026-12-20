// Shared helpers for the Pages Functions.
// There are no accounts: anyone with the link can edit. Every change is written to the
// activity log with a rough description of the device, so surprise edits are easy to spot and undo.

// Writes must come from our own page: JSON body plus a custom header (blocks simple cross-site forms).
export const isOwnWrite = (request) =>
  request.headers.get('X-Diary') === '1' && (request.headers.get('Content-Type') || '').startsWith('application/json');

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

// "iPhone · Safari · Chicago, IL" — device and browser from the User-Agent, rough city from Cloudflare.
export function who(request) {
  const ua = request.headers.get('User-Agent') || '';
  const device =
    /iPad/.test(ua) ? 'iPad' :
    /iPhone/.test(ua) ? 'iPhone' :
    /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Android phone' : 'Android tablet') :
    /CrOS/.test(ua) ? 'Chromebook' :
    /Macintosh|Mac OS X/.test(ua) ? 'Mac' :
    /Windows/.test(ua) ? 'Windows PC' :
    /Linux/.test(ua) ? 'Linux' : 'Unknown device';
  const browser =
    /Edg\//.test(ua) ? 'Edge' :
    /OPR\//.test(ua) ? 'Opera' :
    /Firefox\/|FxiOS/.test(ua) ? 'Firefox' :
    /Chrome\/|CriOS/.test(ua) ? 'Chrome' :
    /Safari\//.test(ua) ? 'Safari' : '';
  const cf = request.cf || {};
  const place = [cf.city, cf.regionCode || cf.region].filter(Boolean).join(', ');
  return [device, browser, place].filter(Boolean).join(' · ').slice(0, 120);
}
