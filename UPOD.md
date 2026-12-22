# Upod fork: how these rules reach users

The Upod web extension uses the rules in `rules/` in two ways:

1. **Bundled** in every extension release, as a baseline.
2. **From the CDN.** cdn-server merges all rules into one file, signs it (Ed25519) and serves it at `/cmp-rules/v1/rules.json`. The extension checks it daily and uses it when the signature is valid and it is newer than the bundled rules.

So a rule fix doesn't need a store release. To ship one:

1. Merge the rule change here.
2. In `Utonomy/platform`, bump the `apps/web-extension/vendor/consent-o-matic` submodule and add a `@datakluis/cdn-server` changeset. The CDN image only rebuilds when its version changes.

## Rules to keep

- **Rules are data, never code.** Only use the existing declarative actions (`click`, `hide`, `checkbox`, `waitcss`, ...). Never add an action type that evaluates code (`eval`, `new Function`, injected scripts). Store policies (Chrome, Firefox, Safari) forbid remotely loaded code, and the rules are now loaded remotely.
- **Breaking format changes need a new format version.** If older engines can't run a rule change, the platform raises `RULES_FORMAT_VERSION` and serves it at `/cmp-rules/v2/`. Older extensions keep receiving `v1`.
- Rules are validated against `rules.schema.json` in the platform CI before they're signed.
