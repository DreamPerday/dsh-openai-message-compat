/** Only match the intended HTTPS origin and /v1 path, allowing trailing slashes. */
export function isTargetBaseUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'amr-link.open-design.ai'
      && (url.port === '' || url.port === '443') && url.username === '' && url.password === ''
      && url.search === '' && url.hash === '' && url.pathname.replace(/\/+$/, '') === '/v1';
  } catch { return false; }
}
