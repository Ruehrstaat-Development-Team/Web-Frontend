import tailwindcss from "@tailwindcss/vite";
import pkg from "./package.json";

// Release name shared by the Sentry SDK and the build-time source map handling.
// The release workflow writes the tag into package.json; SENTRY_RELEASE overrides it.
const sentryRelease: string | undefined = process.env.SENTRY_RELEASE || (pkg as { version?: string }).version || undefined;

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2026-04-01",
  // SPA: the hardened API only lets the browser refresh sessions (HttpOnly cookie + Origin check),
  // so there is nothing for a server renderer to do. Deployed with `nuxt generate` to static hosting.
  ssr: false,
  devtools: { enabled: true },
  sourcemap: { client: true },
  css: [
    // Self-hosted variable fonts (no third-party font CDN): body, headlines/labels, numeric readouts.
    "@fontsource-variable/inter",
    "@fontsource-variable/space-grotesk",
    "@fontsource-variable/jetbrains-mono",
    // vue-sonner 2 no longer injects its own styles.
    "vue-sonner/style.css",
    "~/assets/css/tailwind.css",
  ],
  modules: [
    "shadcn-nuxt",
    "@nuxtjs/color-mode",
    "@sentry/nuxt/module",
    "@nuxt/image",
    "@vee-validate/nuxt",
    "@pinia/nuxt",
    "pinia-plugin-persistedstate/nuxt",
    "@nuxt/icon",
    "nuxt-lucide-icons",
    "nuxt-i18n-micro",
    "@nuxtjs/device",
    "reka-ui/nuxt",
  ],
  app: {
    head: {
      link: [
        { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg", sizes: "any" },
      ],
    },
  },

  //#region Module Configuration
  shadcn: {
    prefix: "",
    componentDir: "@/components/ui",
  },
  colorMode: {
    classSuffix: "",
    classPrefix: "",
  },
  // zod 4 goes through the local `toTypedSchema` util; `@vee-validate/zod` only supports zod 3.
  veeValidate: { typedSchemaPackage: "none" },
  sentry: {
    org: "ruehrstaat",
    project: "web-frontend",
    authToken: process.env.SENTRY_AUTH_TOKEN,
    telemetry: false,
    release: { name: sentryRelease },
    sourcemaps: {
      disable: "disable-upload", // debug IDs are injected, the upload happens in CI
    },
  },
  icon: {
    customCollections: [
      {
        prefix: "rst",
        dir: "./app/assets/icons",
      },
    ],
  },
  i18n: {
    locales: [
      { code: "en", iso: "en-GB", displayName: "English" },
      { code: "de", iso: "de-DE", displayName: "Deutsch" },
    ],
    defaultLocale: "en",
    meta: true,
    localeCookie: "user-locale",
    autoDetectLanguage: true,
    autoDetectPath: "/",
    strategy: "prefix",
    hmr: true,
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ["vue-sonner", "zod", "class-variance-authority", "@vueuse/core", "@lucide/vue", "clsx", "tailwind-merge"],
    },
  },
  //#endregion Module Configuration

  imports: {
    dirs: ["stores", "repository"],
  },

  // Cloudflare Pages deploys `dist/` (same as the previous main-branch setup).
  nitro: {
    output: {
      publicDir: "dist",
    },
  },

  runtimeConfig: {
    public: {
      sentry: {
        dsn: process.env.SENTRY_DSN,
        release: sentryRelease,
        environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
        tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE ?? "1.0"),
        replaysSessionSampleRate: parseFloat(process.env.SENTRY_REPLAY_SAMPLE_RATE ?? "0.1"),
        replaysOnErrorSampleRate: parseFloat(process.env.SENTRY_ERROR_REPLAY_SAMPLE_RATE ?? "1.0"),
      },
      API_BASE_URL: process.env.API_BASE_URL,
    },
  },
});
