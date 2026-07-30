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
 * and change that one.
 *
 * The backend is chosen explicitly rather than through `defaultBackend()`.
 * `defaultBackend()` would reach for Docker or microsandbox on a developer's
 * machine depending on what happens to be installed, and `vercel()` on its own
 * creates a *hosted* sandbox even from local dev — a real VM, really billed,
 * every time someone runs this repo. Being explicit keeps local runs free and
 * identical for everyone, and it is the same agent code either way: nothing
 * below the backend line changes between local and deployed.
 */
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
const hosted = defineSandbox({
  backend: vercel({
    resources: { vcpus: 2 },
    // Egress here is configured, not inherited: eve's default network policy
    // is `allow-all`. Nothing this demo asks the model to write needs the
    // network, so the sandbox gets none.
    networkPolicy: "deny-all",
  }),
});

const local = defineSandbox({
  backend: justbash(),
});

export default process.env.VERCEL ? hosted : local;
