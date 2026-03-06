import type { Plugin, MonitorCore } from './plugin';
import { EventType } from '../types/events';

export class ResourcePlugin implements Plugin {
  name = 'resource';
  private monitor: MonitorCore | null = null;
  private handler: ((e: Event) => void) | null = null;

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;

    this.handler = (event: Event) => {
      const target = event.target as HTMLElement;
      if (!target) return;

      const tagName = target.tagName?.toLowerCase();
      if (!tagName) return;

      // Only monitor script, link (css), img loading failures
      if (tagName !== 'script' && tagName !== 'link' && tagName !== 'img') return;

      const src =
        (target as HTMLScriptElement).src ||
        (target as HTMLLinkElement).href ||
        (target as HTMLImageElement).src ||
        '';

      if (!src) return;

      this.monitor?.report({
        type: EventType.RESOURCE_ERROR,
        tagName,
        src,
      });
    };

    // Use capture phase to catch resource loading errors
    document.addEventListener('error', this.handler, true);
  }

  teardown(): void {
    if (this.handler) {
      document.removeEventListener('error', this.handler, true);
    }
    this.monitor = null;
  }
}
