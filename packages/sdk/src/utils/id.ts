let sessionId: string | null = null;

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older browsers
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getSessionId(): string {
  if (!sessionId) {
    // Try to restore from sessionStorage
    try {
      sessionId = sessionStorage.getItem('__stabilix_sid');
    } catch {
      // sessionStorage might not be available
    }
    if (!sessionId) {
      sessionId = generateId();
      try {
        sessionStorage.setItem('__stabilix_sid', sessionId);
      } catch {
        // Ignore
      }
    }
  }
  return sessionId;
}
