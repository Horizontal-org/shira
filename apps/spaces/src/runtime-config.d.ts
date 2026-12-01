export {};

declare global {
  interface Window {
    RUNTIME_CONFIG?: {
      PUBLIC_QUIZ_URL?: string;
    };
  }
}
