# OpenRouter HTTP 400 — 29 October 2026

## Proven cause

Production `4f6bc2b2e1802f2cb424f07e8b2f67604429020e` used
`google/gemini-2.5-flash-lite`. OpenRouter's authenticated upstream-request UI
showed successful analysis followed by failed Google AI Studio synthesis, one
attempt and no fallback, around 18:18 and 18:20 Europe/Berlin. Vercel requests
`ltsh4-1793294279750-6859d53844cf` and
`vv25r-1793294427959-24fec81bd828` returned HTTP 502 (the app's wrapper for
OpenRouter HTTP 400).

The original handler discarded every upstream error body, incorrectly suggesting
access, credit or model permission for all statuses. Diagnostic commit
`5cc63d0b4436e36cd2520aba29c2f209ba9c021d`, deployment
`dpl_zdhWBCnvqEmhjzazegS2kEhsD56M`, reproduced the same failure once using
the existing authenticated Safari session: Creed / Faceless Men / clean.
Vercel request `jj25z-1793294993896-d7c6e41f36ca` recorded phase `gp50_recipe`,
HTTP 400 and Google's `INVALID_ARGUMENT`:

> The specified schema produces a constraint that has too many states for serving.

Google identified nested array length limits, long enums and complex numeric
matchers as typical contributors. The production synthesis schema combined ten
blocks, eight parameter slots per block, 79 model-key alternatives, routing and
footswitch arrays and numeric bounds. The provider did not identify one uniquely
responsible keyword; asserting that a particular enum alone caused it would go
beyond the evidence. The analysis schema, including `references.maxItems=0`, was
accepted and was not this failure's cause.

## Exact application request contract

Both POSTs use `https://openrouter.ai/api/v1/chat/completions`, server-side Bearer
auth, redirect rejection, 15-second timeout, temperature 0.2, `stream:false`,
and two messages (system instructions/catalog, user JSON metadata/evidence).
No credentials occur in messages. Public `/api/status` confirmed research off;
therefore no tools, plugins, tool choice or search limit was sent.

| Parameter | Analysis | Synthesis |
| --- | --- | --- |
| model | google/gemini-2.5-flash-lite | same |
| response_format | json_schema | json_schema |
| json_schema.name / strict | tone_analysis / true | gp50_recipe / true |
| max_tokens | 2500 | 3500 |
| require_parameters | true | true |
| allow_fallbacks | false | false |
| data_collection | deny | deny |
| max_price prompt / completion | $1 / $5 per million | same |

For `Faceless Men`, `Creed`, `rhythm`, before attaching the returned ToneIntent:
analysis request 4,635 UTF-8 bytes, schema 3,089, messages 1,078 / 60;
synthesis request 38,836 bytes, schema 2,914, messages 31,298 / 60. The actual
second user message also includes the returned ToneIntent, so its exact byte
count varies. No exact historical message transcript is claimed.

The model listing's advertised `structured_outputs` support does not guarantee
acceptance of every schema. This was a schema grammar compilation failure,
not evidence of exhausted credit, a bad API key, tool incompatibility or token
limit exhaustion. Analysis requests with the same account/model succeeded.

Production configuration: Node 24, Vite, API region fra1, function maximum
60 seconds, shared Neon ledger; live generation cap $1 total / $0.02 per request.
Research mode/budget absent, thus disabled. Names/presence of environment
variables were inspected. Vercel's environment export masks sensitive values;
no secrets were recovered, printed, changed or committed.

## Fix and safety

`server/schema.ts` now sends a small structural JSON schema. It retains required
properties, JSON types, `additionalProperties:false` and fixed identity fields,
but moves bounded nested arrays, large model/block enums, numeric bounds and
short-name rules out of Google's decoding grammar. The full catalog, ranges,
routing and eight-slot rules remain in the system instructions.

The existing `validateDraft` and `compile` remain mandatory before any accepted
preset: exactly ten blocks/eight slots, catalog membership and block association,
finite/in-range values, reserved slots, safe routing, footswitches, names,
output and song identity. Invalid output fails closed; it is not repaired into
an accepted arbitrary device command. No weaker JSON mode, model fallback,
provider fallback or automatic paid retry was introduced.

A separate provider protocol revision scopes failure markers. Previously
failed parts can receive one attempt under the corrected schema. Existing
successful cache keys, historical failure markers, counts and worst-case cost
reservations remain intact. Repeating a failure under the corrected revision
still blocks further paid requests. All usual budget/rate/auth checks apply.

HTTP error diagnostics read at most 16 KB and log bounded, key/Bearer/URL-redacted
provider error fields with phase/model/status only. Raw provider text is never
returned to the browser. HTTP 400 now points to request/schema checks rather
than suggesting exhausted credit.

## Regression evidence

339 local tests pass, including the provider-schema regression, secret
redaction/oversized error responses, legacy-failure migration, retained budget
and cache, and hard rejection of invalid block count, parameter count, catalog
IDs, cross-block models, numeric values, routing, footswitches, volume and names.
Build (including lint/typecheck) passes. Existing 72-case V3 strict binary
roundtrip matrix passes. Local Chromium desktop and mobile WebKit journeys pass,
including real 552-byte downloads, storage/reload, version comparison and
simulator readback. These are software checks, not hardware or listening tests.

## References

- [Google structured output limitations](https://ai.google.dev/gemini-api/docs/structured-output#limitations)
- [OpenRouter structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs)
- [Original main](https://github.com/SilasBr7/gp50-tone-studio-audit/tree/4f6bc2b2e1802f2cb424f07e8b2f67604429020e/gp50-song-studio)
