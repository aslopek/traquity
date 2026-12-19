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

**Decision.** The main process looks up TraQuity's latest release, keeps it and downloads the archive. The one argument an `update:*`
channel takes is the boolean of `update:download` that says whether the Java runtime TraQuity downloaded survives the update. It picks one
of two fixed behaviors, so the renderer cannot hand the download a URL, a file name, a size or a folder. It learns the version, the release
notes, the archive's size, the installation (the app directory, whether a Java runtime exists, whether the disk has room) and the running
platform, and only `ready`, `failed`, `unverified` or `unpackFailed` of a download.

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
archive's exact size as the release lists it. The free-space check needs the archive and the installed app together, plus a 50% margin: the
unpacked size of the new version is unknown beforehand, so the installed one stands in for it. There is no cancel button, quitting the app
is the only way to abort.

**Rationale.** The download manager marks a file as coming from the internet (Mark of the Web on Windows,
quarantine on macOS), which brings back the SmartScreen and Gatekeeper warnings on the downloaded archive. Node sets no such marker.

The free-space check covers the disk the archive is written to. Staging beside the app directory keeps the swap a rename on one disk.

**Consequences.**

- Every quit path aborts a running download or unpacking and waits for it to end, at most 10 seconds. The aborted run removes its staging
  directory.
- A killed process can leave the staging directory behind. So can a quit whose 10-second wait runs out: the TUF client takes no abort
  signal, so a check waiting on `tuf-repo.github.com` can outlast the wait. The next update deletes it first.
- An unpacking that outgrows the estimate ends as `unpackFailed`.

## ADR-005: A detached script swaps the app directory after TraQuity exited

**Status:** accepted

**Decision.** Installing is two renames on the disk of the app directory `D`: the current version moves to `.<name of D>.previous`, then the
unpacked version moves to `D`. If the second rename fails, the first one is undone, so `D` holds either the old or the new version, never a
mix. A script does it after TraQuity has exited: PowerShell on Windows, `/bin/sh` on macOS and Linux. Node computes every path and decision
and hands them over as arguments; the script only moves and deletes what it is handed. The script is copied into the staging directory,
because the copy inside `app.asar` cannot be run by a shell.

**Rationale.** Windows cannot replace the files of a running app. The `RunAsNode` fuse rules out using the bundled Electron as a Node
helper. The update installs whenever TraQuity closes, including the restart from Settings into the configuration screen, which then starts
the new version.

**Consequences.**

- A failed swap is silent: TraQuity is gone by then. The next start offers the update again.
- macOS App Management may refuse to rename the ad-hoc-signed `TraQuity.app`. Windows Group Policy may forbid scripts despite
  `-ExecutionPolicy Bypass`. In both cases the old version stays.
- On Linux, the update replaces the root-owned `chrome-sandbox` of the README's former fix by the archive's plain one. The README sets up an
  AppArmor profile for the app's path instead, which survives updates.
- The folder holding `D` must be writable. Where it is not (a non-admin user's `/Applications`, a translocated macOS app), the download
  fails.
- The update keeps or deletes only the Java runtime the config records as downloaded by TraQuity, i.e. with the download's signature. A
  `java` folder found by its name alone is never touched, because its location depends on the working directory TraQuity was started in.
- An unpackaged app has no `D` and cannot update.
- Only a packaged run exercises the scripts; the specs cover the arguments they receive.
