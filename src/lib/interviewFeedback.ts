/**
 * Hook for automatic interview feedback. There is no AI yet: no provider is set,
 * so the page shows only the self-check list. Plug a provider in here later.
 */
export interface FeedbackRequest {
  program: string;
  question: string;
  answer: string;
  seconds: number;
}

export type FeedbackProvider = (req: FeedbackRequest) => Promise<string>;

let provider: FeedbackProvider | null = null;

export function setFeedbackProvider(next: FeedbackProvider | null): void {
  provider = next;
}

export const hasFeedback = (): boolean => provider !== null;

export async function requestFeedback(req: FeedbackRequest): Promise<string | null> {
  return provider ? provider(req) : null;
}
