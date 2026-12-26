# Backend HTTP Security

The Spring backend is a single-user process on `127.0.0.1:23726`, spawned by the Electron shell for the lifetime of one app run. It has no
login, no session and no cookie of its own, and the desktop app is its only client. Most of what a public web backend has to defend against
therefore has no counterpart here, while one thing a public backend never faces does apply: the renderer that calls it is a `file://` page,
whose `Origin` is the literal string `null`.

## ADR-001: CSRF stays disabled; the origin allowlist is what protects state-changing requests

**Status:** SUPERSEDED by ADR-007

**Context:** `SpringSecurityConfig.filterChain` disables Spring Security's CSRF filter, which CodeQL reports as
`java/spring-disabled-csrf-protection` (High). The standard remedy — a synchronizer token in a cookie, echoed back in a header — cannot be
applied to this app:

- The packaged renderer loads over `file://`, so Chromium gives it an opaque origin. Every request it makes to `http://localhost:23726` is
  cross-site, and a cross-site cookie needs `SameSite=None; Secure`, which a plain-HTTP backend cannot set. `CookieCsrfTokenRepository`
  would hand out a token the renderer never receives.
- Angular's built-in XSRF interceptor only attaches `X-XSRF-TOKEN` to relative URLs. Every generated API client targets the absolute
  `http://localhost:23726` from its spec's `servers:` block, so the interceptor would not fire even if the cookie arrived.

Enabling the filter as it stands would `403` every write the shipped app makes.

**Decision:** `csrf` remains disabled. The CORS configuration in the same class is what rejects a foreign origin: `CorsFilter` answers any
request carrying an `Origin` outside `cors.allowed-origins` with `403` before it reaches a controller, preflight and actual request alike.
The CodeQL alert is dismissed as a false positive rather than worked around.

**Rationale:** CSRF is the abuse of ambient authority — a browser attaching a credential the attacker cannot read to a request the attacker
caused. This backend issues no such credential: it has no session cookie, no `Authorization` scheme and no `httpBasic`. A request forged by
another page reaches an endpoint with exactly the authority that page already has by calling it directly, so a token would add nothing that
the origin check does not already provide. Two further properties bound the exposure:

- Every state-changing endpoint is preflighted. `POST` bodies are `application/json`, and `PUT`/`PATCH`/`DELETE` are not simple methods, so
  none of them is reachable by the form-post-without-preflight route. No endpoint accepts `multipart/form-data` or
  `application/x-www-form-urlencoded`. `PUT /config/clients/{clientId}/{clientConfigKey}` takes `text/plain`, which is CORS-safelisted as a
  content type, but `PUT` is preflighted regardless.
- `server.address: 127.0.0.1` keeps the port off the network, so the attacker has to be a page in a browser on the same machine.

**Consequences, accepted:**

- The protection rests on `Origin` being present and honest on cross-origin requests, which is the browser's job rather than this app's. A
  non-browser client on the same machine can call every endpoint unhindered.
- Adding an endpoint that accepts `multipart/form-data`, `application/x-www-form-urlencoded`, or `text/plain` on a `POST` breaks the second
  bullet of the rationale: such a request is a simple request, and a foreign page can send it without a preflight. The `Origin` check still
  rejects it, but the reasoning above no longer has two independent legs. Revisit this ADR rather than adding the endpoint quietly.
- The CodeQL alert recurs on every scan of a branch touching that line and has to be dismissed again. Removing the alert for good means
  giving the app a token channel that does not depend on cookies — the Electron shell handing a per-run secret to the backend the way it
  already hands over the database password, and to the renderer over the IPC bridge — which is a feature in its own right, not a
  configuration change.

## ADR-002: The backend serves HTTPS only using an ephemeral key pair and self-signed certificate

**Status:** ACCEPTED

**Context:** The backend served its API over plain HTTP on `localhost:23726`. The app could not tell its backend from a program that took
the port first, and any program able to capture loopback traffic could read it.

**Decision:** On every start the backend creates a new key pair and a self-signed certificate valid for `127.0.0.1` only, and serves the API
over HTTPS only. Key pair and certificate exist in the backend's memory only: the private key never reaches a file, an output stream or
another process, and neither is stored for a later run. The backend supports TLS 1.3 only, with the post-quantum key exchange and the
cipher suite of ADR-006.

**Rationale:** The one client that has to trust the certificate learns it from the run that created it (ADR-004), so nothing needs a stable
certificate. A key on disk creates an additional attack surface.

**Consequences, accepted:**

- No rotation of certificates and key pair needed, lowering the complexity compared to persisted key pairs and certificates.
- However, the certificate must be transmitted through a trusted channel to the electron main process.
- The JDK has no public API to sign a certificate, so Bouncy Castle will be used.
- TLS cannot be switched off, not even for development.
- A client addressing the backend as `localhost` fails the certificate's name check. That is intended.

## ADR-003: The backend hands information to the app in marked blocks on its standard output

**Status:** ACCEPTED

**Context:** The app needs the certificate of ADR-002, and later features will need to hand over more information from backend to electron
main process, secrets included. The backend's standard output is a stream the app already reads. It can be used for that purpose, but it
needs to be ensured that no secrets leak into the log file or other places.

**Decision:**

- A handover is a block: a start marker line naming the media type of the content, the content lines, an end marker line.
- A block can come at any point of standard output. A marker counts only as a whole line.
- Everything on standard output outside a block is log. Standard error is always log.
- Nothing inside a block ever reaches a log: the backend never logs it, and the app writes neither the block's lines nor its markers to
  `traquity.log`.
- A block of a media type the app does not know is discarded.
- The backend writes every block before it reads any data, from the database or from a third party.

**Rationale:** Markers free the backend from handing over before anything else writes: a handover can follow the banner and the first log
lines, at the moment the backend has what it hands over. The media type lets one channel take several kinds of content. Never logging a
block is required to make the channel fit for secrets.

**Consequences, accepted:**

- A log line that imitates a block, built from portfolio data or a third party's response, is read as one. It can only come after the real
  block. A second block of the same kind will be ignored (ADR-004), reducing the attack surface.
- A forged start marker without an end hides the rest of the log. Diagnosis suffers, but nothing leaks.

## ADR-004: The app trusts only the certificate its backend handed over

**Status:** ACCEPTED

**Context:** The app refuses a self-signed certificate by default. How it comes to trust the one of ADR-002 decides whether TLS achieves
anything or is a pointless theater show.

**Decision:** For one run, the app trusts exactly the first certificate its backend handed over (ADR-003), for the backend's host only. This
holds for the app's window and for its own check whether the backend is up. Every other host the app connects to, such as the update check
and download, AI model downloads and the Java download, keeps its usual verification. Also connecting to external servers for exchange
rates, market data or dividends is not affected. The backend's certificate is never accepted for any of these. Nothing goes into the
operating system's trust stores, and nothing is persisted. A backend that hands over no certificate, or content that is no certificate, is
never trusted: the app does not count it as started and sends no request to it. The app calls the backend at `https://127.0.0.1:23726`. Its
content security policy defines the backend's and the H2 console's exact addresses and no other local port, and a link it hands to the
operating system is refused when its host is, or resolves to, a loopback address.

**Rationale:**

- Accepting any certificate on `127.0.0.1` lets an impostor through.
- A certificate in the operating system's trust store lets anything holding its key impersonate any site to every program trusting that
  store. It also needs elevated rights and outlives uninstalling.
- A content security policy open to every local port lets an injected script send whatever the page holds to any program listening on
  the machine.

**Consequences, accepted:**

- A backend the app does not count as started ends where an unreachable one ends. A refused certificate looks like a start that never
  finishes. `traquity.log` needs to contain a hint to this.
- The trust lasts one run, so nothing has to be cleaned up.

## ADR-005: The database console is served on the API's key pair and certificate

**Status:** ACCEPTED

**Context:** The database console on `localhost:29232` is where the user types the database password. H2's own TLS mode brings a built-in
key that is public, and writes it to a key store file in the user's home directory.

Leaving this loose end jeopardizes the purpose of this epic. An attacker no longer needs to connect to the API to steal or manipulate data,
instead the database password for direct access is presented in this channel.

**Decision:** The backend's own web server serves the console over HTTPS on `127.0.0.1:29232`, on the key pair and certificate of ADR-002.
H2's own TLS mode is never used. The console address the backend reports starts with `https://127.0.0.1`.

**Rationale:** Both ports belong to one process, so a second key pair would double the handover and the trust for no gain. H2's own TLS
mode encrypts with a key everyone has.

**Consequences, accepted:**

- The console is no longer served by H2's own web server, so whatever serves it keeps its port and its behavior for the user.
- Only the console's responses allow being framed, since the app embeds it. Every API response forbids it.

## ADR-006: The backend accepts post-quantum key exchange and AES-256 only

**Status:** ACCEPTED

**Context:** Someone can record encrypted traffic today and decrypt it once quantum computers can break the classical key exchange. TLS 1.3
has a key exchange that protects against this, `X25519MLKEM768`. It combines a classical method with a post-quantum one and stays secure as
long as one of the two does. The app and current Java 25 builds support it.

**Decision:**

- `X25519MLKEM768` is the only key exchange the backend accepts. There is no fallback to a classical one.
- `TLS_AES_256_GCM_SHA384` is the only cipher suite.
- The certificate keeps a classical signature, because Java's TLS does not support post-quantum certificates yet.
- All of this applies to the API and the database console.

**Rationale:**

- The app is the only client and ships together with the backend, so there are no older clients to support.
- Without a fallback, a connection either uses the post-quantum key exchange or fails. Nobody has to check which one was used.
- The traffic itself has to withstand quantum computers too, not only the key exchange. The best known quantum attack on AES at most halves
  its effective key length, so AES-256 stays as strong as a 128-bit key is today.
- The certificate's key only signs the handshake, which proves the backend's identity. The keys that encrypt the traffic come from the key
  exchange alone, so breaking the certificate's key later does not make recorded traffic readable. To impersonate the backend, an attacker
  has to break the key while the app is running. But every start creates a new one (ADR-002).

**Consequences, accepted:**

- Not every Java 25 runtime continues to work. Older builds do not support `X25519MLKEM768`.
- Later third-party clients need a TLS library that supports `X25519MLKEM768`.
- Once Java and Electron support post-quantum certificates, the signature can be switched, too. The certificate is new on every start, so
  there is nothing to migrate.

## ADR-007: CSRF remains disabled

**Status:** ACCEPTED, supersedes ADR-001

**Context:** ADR-001 kept Spring Security's CSRF filter disabled and argued over a plain-HTTP backend. With ADR-002 the backend serves
HTTPS on a certificate only the app trusts. The follow-up authorization epic is going to add credentials.

**Decision:**

- CSRF protection stays disabled, and no CSRF token is introduced.
- The backend accepts credentials only in a request header set by the app's code. It never uses cookies for credentials, and does not read
  credentials from query parameters or form request bodies.
- The database console is H2's own application and keeps its own login.

**Rationale:**

- CSRF works because browsers attach cookies automatically, even to requests triggered by a foreign page. A credential that the app's code
  has to add to each request is missing from such a forged request, so the backend rejects it. A CSRF token would add no protection.
- Over TLS, a page in a normal browser cannot complete a connection to the backend at all, since a self-signed certificate is used.
- A second layer protects the backend even if a user tells their browser to accept the certificate. Browsers send a preflight before every
  state-changing request, because `POST` bodies are `application/json` and `PUT`, `PATCH` and `DELETE` always need one. The origin allowlist
  rejects foreign origins, both in the preflight and in the actual request.

**Consequences, accepted:**

- This decision needs to be revisited before storing credentials in a cookie, for example a session cookie.
- Browsers can call a `POST` endpoint without a preflight if it has no request body, or accepts `multipart/form-data`,
  `application/x-www-form-urlencoded` or `text/plain`. This decision needs to be revisited before adding one of those.
- The CodeQL alert `java/spring-disabled-csrf-protection` keeps recurring and is dismissed as a false positive, with a reference to this
  ADR.
