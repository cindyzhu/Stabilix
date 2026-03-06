import crypto from 'crypto';

/**
 * Generate a fingerprint for error grouping.
 * Takes the error message + first 3 normalized stack frames.
 */
export function generateFingerprint(message: string, stack: string): string {
  const normalizedFrames = normalizeStack(stack);
  const input = `${message}\n${normalizedFrames}`;
  return crypto.createHash('md5').update(input).digest('hex').slice(0, 16);
}

function normalizeStack(stack: string): string {
  if (!stack) return '';

  const lines = stack.split('\n');
  const frames: string[] = [];

  for (const line of lines) {
    // Match common stack frame patterns and strip line/column numbers
    const trimmed = line.trim();
    if (trimmed.startsWith('at ')) {
      // Remove line:column numbers (e.g., :123:45)
      const normalized = trimmed.replace(/:\d+:\d+\)?$/g, ')');
      frames.push(normalized);
      if (frames.length >= 3) break;
    }
  }

  return frames.join('\n');
}
