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

**Decision.** Every check loads GitHub's trusted root from `https://tuf-repo.github.com` through TUF, starting from GitHub's root metadata
version 10, shipped with the app as `electron/update/github-tuf-root.json`. The TUF client keeps the last timestamp, snapshot and targets
metadata in `~/traquity/tuf/`, so a rollback of those is detected across checks too.

**Why not ship the trusted root.** The timestamp does not contain the certificate of the authority that signed it, and GitHub replaces
that certificate about every six months. Only a current trusted root can supply it.

**The pinned root may expire.** Every check walks from it to the newest root published; only the newest root reached must not be expired.

**The cache is re-seeded on every check (`forceInit`).** Any process running as the user can write `~/traquity/tuf/`, and the TUF client
trusts the root it finds there as it is. Re-seeding makes the pinned root inside `app.asar` the root of trust on every check. Cached
timestamp, snapshot and targets metadata are used only if they verify against the root reached.

**Consequences.**

- The newest root reached is not remembered across checks. A party able to serve `tuf-repo.github.com` could end the walk at an older,
  unexpired root.
- Every check fetches each root published after version 10, one request per version.
- Deleting `~/traquity/tuf/` is safe: it only loses the rollback detection for timestamp, snapshot and targets metadata.
- The TUF client copies the pinned root out of `app.asar` with `fs.copyFileSync`, which only a packaged run can confirm.
- The TUF client takes no abort signal. A quit during a TUF request lets the check finish; the download refuses to place the archive
  once the quit signal aborted.

## ADR-003: The main process looks up the release and downloads it

**Status:** accepted

**Decision.** The main process looks up TraQuity's latest release and downloads the archive. The one argument an `update:*` channel takes is
the boolean of `update:download` that says whether the Java runtime TraQuity downloaded survives the update. It picks one of two fixed
behaviors only. The renderer cannot hand the download a URL or any other parameter to control what is downloaded.

**Rationale.** The renderer displays untrusted content, the release notes among it, so nothing the download reads or writes may come from
it. The running platform, which selects the archive, is only known in the main process. One zod schema covers the release where it arrives.

**Consequences.**

- The lookup sends the same request to the same host at the same time as the renderer's check did.
- `https://api.github.com` is no longer required in the CSP.
- Browser dev mode has no bridge, so it shows no update button.
- The archive's URL is built from the tag and the archive's name. The release's own download URL is never read.

## ADR-004: The archive is staged beside the app directory through Node, and only a quit aborts it

**Status:** accepted

**Decision.** The archive streams through Node's `fetch` and `fs` into `<archive>.download` in a staging directory beside the app directory.
It is renamed to `<archive>` once it passed the integrity check, then unpacked into the same staging directory. The byte cap uses the
archive's exact size as the release lists it. The free-space check needs the archive and the installed app together and a margin, since the
unpacked size of the new version is unknown beforehand.

There is no cancel button, quitting the app is the only way to abort.

**Rationale.** A browser's download manager marks a file as coming from the internet (Mark of the Web on Windows, quarantine on macOS),
which brings back the SmartScreen and Gatekeeper warnings on the downloaded archive. Node sets no such marker.

**Consequences.**

- Every quit path aborts a running download or unpacking and waits for it to end, at most 10 seconds. The aborted run removes its staging
  directory.
- A killed process can leave the staging directory behind. So can a quit whose 10-second wait runs out: the TUF client takes no abort
  signal, so a check waiting on `tuf-repo.github.com` can outlast the wait. The next update deletes it first.
- An unpacking that outgrows the estimate ends as `unpackFailed`.

## ADR-005: A detached script swaps the app directory after TraQuity has exited

**Status:** accepted

**Decision.** Every shutdown with an unpacked update starts a script that outlives the process: PowerShell on Windows, `/bin/sh` on macOS
and Linux. It waits for TraQuity's process to exit, moves the app directory aside, moves the new version into its place, then deletes the
old one. The main process computes every path and decides what happens to the Java runtime managed by TraQuity. The script only moves and
deletes what it is handed.

**Rationale.** Windows does not let a running app replace its own files, so the swap must run in a process outside the app. The bundled
Electron cannot be that process, since the `RunAsNode` fuse is turned off.

**Consequences.**

- The swap is two renames. If the second one fails, the old version moves back, so the app directory holds either version, never a mix.
- A failed swap is silent: TraQuity no longer runs to report it. The old version stays and the next start offers the update again.
- The folder around the app directory must be writable, and macOS App Management can refuse to rename the bundle. Either way, the old
  version stays.
- PowerShell runs the unsigned script under `-ExecutionPolicy RemoteSigned`, never `Bypass`, which virus scanners treat as suspicious.
  `RemoteSigned` only demands a signature from files Windows marked as downloaded. This is not the case here, since node writes it to disk.
  Group Policy can still forbid scripts.
- Windows PowerShell does not run as a detached process. A short-lived PowerShell starts the script through `Start-Process`.
