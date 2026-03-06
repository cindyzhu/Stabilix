import type { MonitorEvent } from '../types/events';

export function transport(url: string, data: MonitorEvent[]): void {
  const payload = JSON.stringify(data);

  // Primary: sendBeacon (works during page unload)
  if (navigator.sendBeacon) {
    const blob = new Blob([payload], { type: 'text/plain' });
    const sent = navigator.sendBeacon(url, blob);
    if (sent) return;
  }

  // Fallback: img pixel for small payloads
  if (payload.length < 2000) {
    const img = new Image();
    img.src = `${url}?data=${encodeURIComponent(payload)}`;
    return;
  }

  // Last fallback: XHR
  const xhr = new XMLHttpRequest();
  xhr.open('POST', url, true);
  xhr.setRequestHeader('Content-Type', 'application/json');
  xhr.send(payload);
}
