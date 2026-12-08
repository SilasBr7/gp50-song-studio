# Dependency review

The baseline npm audit (`/private/tmp/gp50-alpha-audit.json`) reported four affected packages in the ESLint development dependency tree. It counted one critical finding for `cross-spawn` and three moderate findings for `minimatch`, `@eslint/config-array`, and `eslint`. The latter two inherited the `minimatch` finding.

| Package | Previous | Resolved | Reason |
| --- | --- | --- | --- |
| `eslint` | 10.13.0 | 10.16.0 | Uses `minimatch` 11 within the existing ESLint 10 range |
| `@eslint/config-array` | 0.23.5 | 0.23.7 | Uses the same `minimatch` 11 range as ESLint |
| `cross-spawn` | 7.0.6 | 7.1.2 | Clears the reported Windows command and argument injection advisories |
| `minimatch` | 10.2.6 | 11.0.11 | Clears the reported glob amplification and literal escaping advisories |
| `brace-expansion` | 5.0.12 | 5.1.4 | Transitive dependency resolved by npm for `minimatch` |
| `@isaacs/nonrecursive-glob-match` | — | 1.1.0 | New transitive dependency of `minimatch` 11 |

Baseline advisory references for [Windows batch-file command injection](https://github.com/advisories/GHSA-ghv9-86vm-4v8m), [Windows argument injection](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [Windows command injection](https://github.com/advisories/GHSA-w3gc-668g-rf8f), [glob amplification](https://github.com/advisories/GHSA-g3hv-75wg-m249), and [literal escaping](https://github.com/advisories/GHSA-c859-jr93-m5j4).

## Compatibility

All five upgrades and the new transitive package are in the development dependency tree. The existing manifest, Node 24 engine requirement, TypeScript 7.0.2 pin, and runtime dependency versions are preserved. ESLint 10.16.0 satisfies the existing ESLint range and the declared ESLint peer ranges of `@babel/eslint-parser` and `@eslint/js`. Node 24 satisfies the engine requirements of ESLint, `@eslint/config-array`, and `minimatch`.

The main compatibility risk is a change in how the lint configuration matches file and ignore patterns after the transitive `minimatch` major upgrade. ESLint and its config-array package both declare support for that major. npm also refreshed peer flags on lockfile entries whose versions stayed the same.

## Verification

Both npm commands ran from `gp50-song-studio` with Node 24.12.0 and npm 11.6.2.

```sh
nvm use 24.12.0
npm audit fix --package-lock-only --ignore-scripts --cache /private/tmp/gp50-npm-cache-verified
npm audit --package-lock-only --include=dev --include=optional --json --cache /private/tmp/gp50-npm-cache-verified
```

Both commands reported zero vulnerabilities. The lockfile root matches the manifest's dependency ranges and engine requirement. A coordinated clean install under Node 24.12.0 succeeded. The installed-tree audit also reported zero vulnerabilities, and all 454 tests and the production build passed. The build includes ESLint and TypeScript checks. The final 454-test run includes the packaging regression checks. Full build from the unpacked source archive without Git also passed. Final release verification is recorded in [PUBLIC-RELEASE.md](https://github.com/SilasBr7/gp50-song-studio/blob/main/docs/PUBLIC-RELEASE.md).
