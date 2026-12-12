# Update

## ADR-001: The integrity check is sigstore-js plus TraQuity's own rules

**Status:** accepted

**Decision.** A downloaded release archive is checked against GitHub's release attestation with sigstore-js, and TraQuity checks what
sigstore-js leaves out. The rules themselves are documented once, on `checkReleaseAttestation` in
`traquity-client-angular/electron/update/release-attestation.js`, each marked with who checks it.

- **sigstore-js** (`@sigstore/verify`, `@sigstore/tuf`): fetches GitHub's trusted root through TUF; checks the timestamp against the
  timestamp authority valid at its signing time, found by issuer and serial number, with that authority's chain; checks the signing
  certificate's chain through a certificate authority valid at the signing time, every certificate of it valid then; checks the
  subject alternative name and the DSSE signature over the pre-authentication encoding.
- **TraQuity**: the bundle's exact shape (one timestamp, one signature, the media and payload types); the timestamp's status and the
  authority's extended key usage, as RFC 3161 requires them; the signing certificate's key usage, basic constraints and extended key
  usage, as RFC 5280 defines them for signing code; the statement referencing TraQuity's repository, the tag, the archive and its digest.

**The certificate and timestamp checks follow the RFCs, not the certificates GitHub issues today.** An extension the RFC treats as
optional restricts the certificate only where it is present, and nothing the RFC permits is refused. Rejecting a certificate for a
detail GitHub may change without notice would fail every update download without adding security: the chain to GitHub's trusted root and
the subject alternative name already establish who signed.

The verifier runs with no transparency log entries and no signed certificate timestamps required: GitHub's release attestations have
neither.

**Declined: a verifier on bare `node:crypto`.** It needs about 1,000 lines more of DER, CMS and TUF code. This increases complexity and
potentially introduces bugs.

**Consequences.**

- Whatever cannot be evaluated is a violation: no attestation, an unreachable host, a malformed answer, a TUF failure. There are no soft
  fails. No rule is ever skipped.
- A sigstore-js update can change half of the rule set. Its changelog is read for verification changes before a bump.
- Every check is made at the signing time, so the specs run against GitHub's real attestations and trusted root and never need a refresh.

## ADR-002: GitHub's trusted root is fetched through TUF on every check, from a pinned root on

**Status:** accepted

**Decision.** Every check loads GitHub's trusted root from `https://tuf-repo.github.com` through TUF. The TUF client keeps the newest root
and the last timestamp, snapshot and targets metadata in `~/traquity/tuf/`, so a rollback to older metadata is detected across checks too.
An empty cache is seeded from GitHub's root metadata version 10, shipped with the app as `electron/update/github-tuf-root.json`.

**Why not ship the trusted root.** The timestamp does not contain the certificate of the authority that signed it, and GitHub replaces
that certificate about every six months. Only a current trusted root can supply it.

**The pinned root may expire.** It only seeds an empty cache. Every check walks from the newest root known so far to the newest one
published; only the newest root reached must not be expired.

**The cache is never re-seeded while it holds a root.** `forceInit` would discard the newest root reached, and with it the rollback
detection.

**Consequences.**

- Deleting `~/traquity/tuf/` is safe: the next check starts from the pinned root again.
- The TUF client copies the pinned root out of `app.asar` with `fs.copyFileSync`, which only a packaged run can confirm.
- The TUF client takes no abort signal. A quit during a TUF request lets the check finish; the download refuses to place the archive
  once the quit signal aborted.

## ADR-003: The main process looks up the release and downloads it

**Status:** accepted

**Decision.** The main process looks up TraQuity's latest release, keeps it, picks the folder and downloads the archive into it. No
`update:*` channel takes an argument: the renderer cannot hand the download a URL, a file name, a size or a folder. It learns the version,
the release notes, the archive's size and the running platform, and only `completed`, `failed` or `unverified` of a download.

**Rationale.** The renderer displays untrusted content, the release notes among it, so nothing the download reads or writes may come from
it. The running platform, which selects the archive, is only known in the main process. One zod schema covers the release where it arrives.

**Consequences.**

- The lookup sends the same request to the same host at the same time as the renderer's check did.
- `https://api.github.com` is no longer required in the CSP.
- Browser dev mode has no bridge, so it shows no update button.
- The archive's URL is built from the tag and the archive's name. The release's own download URL is never read.

## ADR-004: The archive is staged in the picked folder through Node, and only a quit aborts it

**Status:** accepted

**Decision.** The archive streams through Node's `fetch` and `fs` into `<archive>.download` in the picked folder. It is renamed to
`<archive>` once it passed the integrity check. The free-space check and the byte cap both use the archive's exact size as the release lists
it. There is no cancel button, quitting the app is the only way to abort.

**Rationale.** The download manager marks a file as coming from the internet (Mark of the Web on Windows,
quarantine on macOS), which brings back the SmartScreen and Gatekeeper warnings on the downloaded archive. Node sets no such marker.

The free-space check covers the disk the archive is written to, and the last step is a rename on that disk.

**Consequences.**

- Every quit path aborts a running download and waits for it to end, at most 10 seconds. The aborted download removes its staging file.
- A killed process can leave `<archive>.download` behind. So can a quit whose 10-second wait runs out: the TUF client takes no abort signal,
  so a check waiting on `tuf-repo.github.com` can outlast the wait.
