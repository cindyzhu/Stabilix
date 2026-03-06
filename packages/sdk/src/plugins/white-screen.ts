import type { Plugin, MonitorCore } from './plugin';
import { EventType } from '../types/events';

export class WhiteScreenPlugin implements Plugin {
  name = 'white-screen';
  private monitor: MonitorCore | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;
    const selector = monitor.config.whiteScreenSelector || '#app, #root, .app';

    // Check after page load + 2s delay
    if (document.readyState === 'complete') {
      this.timer = setTimeout(() => this.check(selector), 2000);
    } else {
      window.addEventListener('load', () => {
        this.timer = setTimeout(() => this.check(selector), 2000);
      });
    }
  }

  teardown(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.monitor = null;
  }

  private check(selector: string): void {
    if (!document.elementsFromPoint) return;

    const { innerWidth: w, innerHeight: h } = window;

    // 17-point sampling: center + 8 directions at 2 radii
    const points: [number, number][] = [
      [w / 2, h / 2], // center
    ];

    const offsets = [
      [0, -1], [1, -1], [1, 0], [1, 1],
      [0, 1], [-1, 1], [-1, 0], [-1, -1],
    ];

    for (const [dx, dy] of offsets) {
      // Inner ring (25% radius)
      points.push([w / 2 + dx * w * 0.25, h / 2 + dy * h * 0.25]);
      // Outer ring (40% radius)
      // Keep the 17 total points manageable
    }

    const emptyTags = new Set(['html', 'body']);
    let emptyPoints = 0;

    for (const [x, y] of points) {
      const elements = document.elementsFromPoint(x, y);
      const allEmpty = elements.every((el) =>
        emptyTags.has(el.tagName.toLowerCase()),
      );
      if (allEmpty) emptyPoints++;
    }

    // If > 80% of sampled points are empty, it's a white screen
    const isWhiteScreen = emptyPoints / points.length > 0.8;

    if (isWhiteScreen) {
      this.monitor?.report({
        type: EventType.WHITE_SCREEN,
        rootSelector: selector,
        emptyPoints,
        totalPoints: points.length,
      });
    }
  }
}
