import { defineSandbox } from "eve/sandbox";
import { justbash } from "eve/sandbox/just-bash";
import { vercel } from "eve/sandbox/vercel";

/**
 * Where code the model writes actually runs (capability 05).
 *
 * The built-in `bash`, `read_file`, `write_file`, `glob` and `grep` tools all
 * proxy into this sandbox, so the model gets a shell without any of it running
 * in the app runtime. `/workspace` is the same namespace on every backend, and
 * the sandbox holds none of this app's environment.
 *
 * The values here are mirrored in `lib/sandbox-config.ts` for the metric grid on
 * capability 05, because `/eve/v1/info` reports that a sandbox module exists but
 * not which backend it resolved to. This file is the source of truth; change it
 * and change that one — and `SANDBOX_TS` in `lib/agent-source.ts`, which is the
 * excerpt the page displays.
 *
 * The backend is chosen explicitly rather than through `defaultBackend()`.
 * `defaultBackend()` would reach for Docker or microsandbox on a developer's
 * machine depending on what happens to be installed, and `vercel()` on its own
 * creates a *hosted* sandbox even from local dev — a real VM, really billed,
 * every time someone runs this repo. Being explicit keeps local runs free and
 * identical for everyone, and it is the same agent code either way: nothing
 * below the backend line changes between local and deployed.
 *
 * ---
 *
 * Each branch is built inside a function, and that is load-bearing rather than
 * stylistic. eve strips the local backends out of a hosted server bundle and
 * leaves a stub in their place that throws "Local sandbox backends are pruned
 * from hosted server bundles". Constructing both definitions eagerly therefore
 * ran `justbash()` during module initialisation on Vercel and crashed the eve
 * function on every `/eve/v1/*` request — the deployed agent was completely
 * dead while local development looked perfect, because nothing is pruned
 * locally. Only the branch that is actually taken may be evaluated.
 *
 * The condition is widened to `VERCEL_ENV` as well, so that a hosted runtime
 * missing one of the two flags still lands on the hosted branch. Getting this
 * wrong in the safe direction costs a needless hosted sandbox; getting it wrong
 * in the other direction takes the whole service down.
 */
const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

/**
 * Neither definition authors `bootstrap()` or seeds `agent/sandbox/workspace/`.
 * Both make the Vercel build prewarm a sandbox template, and a prewarm failure
 * fails the whole deploy — and nothing here needs a pre-installed package.
 *
 * Neither authors `onSession()` either: it runs once per durable session, which
 * would create a sandbox for every visitor including the five capabilities that
 * never touch one. Network policy goes on the factory instead, so the sandbox
 * stays lazy and the policy still applies to the session that does use it.
 */
const hosted = () =>
  defineSandbox({
    backend: vercel({
      resources: { vcpus: 2 },
      // Egress here is configured, not inherited: eve's default network policy
      // is `allow-all`. Nothing this demo asks the model to write needs the
      // network, so the sandbox gets none.
      networkPolicy: "deny-all",
    }),
  });

const local = () =>
  defineSandbox({
    backend: justbash(),
  });

export default onVercel ? hosted() : local();
