import { SourceMapConsumer } from 'source-map';
import { getSourcemap } from '../db/queries';

interface OriginalPosition {
  source: string | null;
  line: number | null;
  column: number | null;
  name: string | null;
}

/**
 * Restore a minified stack trace to original source positions.
 */
export async function restoreStack(
  appId: string,
  version: string,
  stack: string,
): Promise<string> {
  if (!stack) return stack;

  const lines = stack.split('\n');
  const restored: string[] = [];

  for (const line of lines) {
    const match = line.match(/at\s+(.+?)\s*\(?(https?:\/\/[^:]+|[^:]+):(\d+):(\d+)\)?/);
    if (!match) {
      restored.push(line);
      continue;
    }

    const [, fnName, filename, lineStr, colStr] = match;
    const lineNo = parseInt(lineStr, 10);
    const colNo = parseInt(colStr, 10);

    // Extract just the filename from the full URL
    const shortFilename = filename.split('/').pop() || filename;

    try {
      const smRow = getSourcemap(appId, version, shortFilename);
      if (!smRow) {
        restored.push(line);
        continue;
      }

      const consumer = await new SourceMapConsumer(JSON.parse(smRow.sourcemap));
      const pos = consumer.originalPositionFor({ line: lineNo, column: colNo });
      consumer.destroy();

      if (pos.source) {
        restored.push(
          `    at ${pos.name || fnName} (${pos.source}:${pos.line}:${pos.column})`,
        );
      } else {
        restored.push(line);
      }
    } catch {
      restored.push(line);
    }
  }

  return restored.join('\n');
}
