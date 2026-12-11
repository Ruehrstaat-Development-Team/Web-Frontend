import { useRuntimeConfig } from "#imports";
import * as Sentry from "@sentry/nuxt";

// The @sentry/nuxt module adds router-aware browser tracing and Vue error handling itself.
const { sentry } = useRuntimeConfig().public;

Sentry.init({
  dsn: sentry.dsn || undefined,
  enabled: !import.meta.dev,
  release: sentry.release || undefined,
  environment: sentry.environment || undefined,
  sampleRate: 1.0,
  tracesSampleRate: sentry.tracesSampleRate,
  replaysSessionSampleRate: sentry.replaysSessionSampleRate,
  replaysOnErrorSampleRate: sentry.replaysOnErrorSampleRate,
  integrations: [Sentry.replayIntegration(), Sentry.browserProfilingIntegration(), Sentry.browserApiErrorsIntegration()],
});
