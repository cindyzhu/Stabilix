export function getPageUrl(): string {
  return window.location.href;
}

export function normalizeUrl(url: string): string {
  try {
    const u = new URL(url, window.location.origin);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}
