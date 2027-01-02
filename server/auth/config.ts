/** Authentication settings, read from the environment (see .env.example). */
export interface AuthConfig {
  /** Public address of the app, used for OAuth redirect URIs and the origin check. */
  publicUrl: URL;
  /** Secure cookies (HTTPS only, `__Host-` prefix). On when PUBLIC_URL is https. */
  secureCookies: boolean;
  /** Session lifetime, renewed while the session is used. */
  sessionDays: number;
  /**
   * "open": anyone can create an account. "invite": only with an invitation
   * from the owner (the first account). "closed": only the very first account.
   */
  registration: "open" | "invite" | "closed";
  /** Behind a reverse proxy: the scheme from X-Forwarded-Proto, the client address from a header (rate limiting). */
  trustProxy: boolean;
  /**
   * Where the client address is, with trustProxy: the X-Forwarded-For entry added by our own proxies (Cloud Run,
   * nginx; the default), or Cloudflare's CF-Connecting-IP (TRUST_PROXY=cloudflare). Never both: a header our proxy
   * does not set comes from the client, and a client could pick its own address to escape the limits.
   */
  addressHeader?: "x-forwarded-for" | "cf-connecting-ip";
  /** How many proxies of ours append to X-Forwarded-For (PROXY_HOPS, 1 on Cloud Run; 2 behind a load balancer). */
  proxyHops?: number;
  /** Sign-in and sign-up attempts allowed per client address in 15 minutes. */
  attemptsPerAddress: number;
  /** Shown on the privacy page (docs/privacy.md): who is responsible, where the app runs and with whom, whom to ask. */
  privacyController?: string;
  privacyHosting: string;
  privacyContact: string;
}

export function authConfigFromEnv(env: NodeJS.ProcessEnv, port: number): AuthConfig {
  const publicUrl = new URL(env.PUBLIC_URL?.trim() || `http://localhost:${port}`);
  const secureEnv = env.COOKIE_SECURE?.trim();
  return {
    publicUrl,
    secureCookies: secureEnv ? secureEnv === "true" : publicUrl.protocol === "https:",
    sessionDays: Math.max(1, Number(env.SESSION_DAYS) || 30),
    registration: env.REGISTRATION?.trim() === "closed" ? "closed" : env.REGISTRATION?.trim() === "invite" ? "invite" : "open",
    trustProxy: env.TRUST_PROXY?.trim() === "true" || env.TRUST_PROXY?.trim() === "cloudflare",
    addressHeader: env.TRUST_PROXY?.trim() === "cloudflare" ? "cf-connecting-ip" : "x-forwarded-for",
    proxyHops: Math.min(5, Math.max(1, Math.trunc(Number(env.PROXY_HOPS)) || 1)),
    attemptsPerAddress: Math.max(1, Number(env.AUTH_ATTEMPTS_PER_ADDRESS) || 100),
    privacyController: env.PRIVACY_CONTROLLER?.trim().slice(0, 200) ?? "",
    privacyHosting: env.PRIVACY_HOSTING?.trim().slice(0, 300) ?? "",
    privacyContact: env.PRIVACY_CONTACT?.trim().slice(0, 200) ?? "",
  };
}
