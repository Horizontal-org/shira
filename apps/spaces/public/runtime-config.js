// Development fallback, production serves this file dynamically from nginx
window.RUNTIME_CONFIG = {
  PUBLIC_QUIZ_URL: `${window.location.protocol}//${window.location.hostname}:3001`,
};
