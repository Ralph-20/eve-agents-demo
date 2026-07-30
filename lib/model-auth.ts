/**
 * Whether a model credential is available to the agent service.
 *
 * Read on the server and passed to the workspace as a plain boolean, so the
 * decision to play a fixture is made before a call is attempted rather than
 * after one fails. A visitor with nothing configured gets a labelled MOCK
 * stream; a visitor with credentials gets the real agent.
 *
 * On Vercel, OIDC is supplied per request and the AI Gateway needs no key, so
 * the platform's own flag is the credential.
 */
export function hasModelAuth(): boolean {
  return Boolean(
    process.env.AI_GATEWAY_API_KEY ||
      process.env.VERCEL_OIDC_TOKEN ||
      process.env.VERCEL,
  );
}
