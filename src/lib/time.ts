/** True if a timestamp is from the last 24 hours. */
export const isFresh = (iso: string) => Date.now() - new Date(iso).getTime() < 86_400_000;
