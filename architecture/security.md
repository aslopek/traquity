# Backend HTTP Security

The Spring backend is a single-user process on `127.0.0.1:23726`, spawned by the Electron shell for the lifetime of one app run. It has no
user accounts and no cookies. Its clients are the desktop app and the third-party apps the user registered, and each of them sends a token
with its requests. Much of what a public web backend has to defend against therefore has no counterpart here, while two things a public
backend never faces do apply: other programs on the same machine can reach it, and the renderer that calls it is a `file://` page, whose
`Origin` is the literal string `null`, or `file://` for images loaded with CORS.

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
- A block larger than the app allows is discarded, so one without an end marker cannot fill up the memory.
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
- The backend accepts credentials only in a request header set by the app's code or, on a WebSocket, in a message sent by the app's code. It
  never uses cookies for credentials, and does not read credentials from query parameters or form request bodies.
- The database console is H2's own application and keeps its own login.

**Rationale:**

- CSRF works because browsers attach cookies automatically, even to requests triggered by a foreign page. A credential that the app's code
  has to add to each request is missing from such a forged request, so the backend rejects it. A CSRF token would add no protection.
- Browsers do not let a page set headers on a WebSocket handshake, so the credential has to follow in a message. The same reasoning holds: a
  foreign page that opens a WebSocket does not know the credential and cannot send it.
- Over TLS, a page in a normal browser cannot complete a connection to the backend at all, since a self-signed certificate is used.
- A second layer protects the backend even if a user tells their browser to accept the certificate. Browsers send a preflight before every
  state-changing request, because `POST` bodies are `application/json` and `PUT`, `PATCH` and `DELETE` always need one. The origin allowlist
  rejects foreign origins, both in the preflight and in the actual request.

**Consequences, accepted:**

- This decision needs to be revisited before storing credentials in a cookie, for example a session cookie.
- Electron adds the token to every image request for a logo in TraQuity's window (ADR-014), including one the framed database console
  triggers.
- Browsers can call a `POST` endpoint without a preflight if it has no request body, or accepts `multipart/form-data`,
  `application/x-www-form-urlencoded` or `text/plain`. This decision needs to be revisited before adding one of those.
- The CodeQL alert `java/spring-disabled-csrf-protection` keeps recurring and is dismissed as a false positive, with a reference to this
  ADR.

## ADR-008: Every request needs a token

**Status:** ACCEPTED

**Context:** TLS encrypts the channel but does not authenticate clients. Without a further check, every program on the machine that accepts
the backend's certificate reaches every operation, including switching on dev mode and reading the database password. The backend has to
tell TraQuity from other programs, and other programs from each other. ADR-007 requires every credential to travel in a request header or in
a message the page sends itself.

**Decision:**

- Every request needs a token in its `Authorization: Bearer` header. Exempt are preflight requests, the three entry points a third-party app
  reaches before it has a token (challenge, registration request and access request; ADR-010, ADR-011), and the WebSocket handshake, which
  authenticates with its first message (ADR-013).
- On every start the backend creates TraQuity's token, 256 random bits in memory, and hands it to TraQuity as a block of its own media type
  (ADR-003), before it reads any data. It reaches every operation.
- TraQuity accepts the first token of a run only, sends it on every request to its backend and to no other host, never logs it and never
  stores it. A backend that hands over no token is never trusted: TraQuity does not count it as started.
- A request holding no token, an unknown token or an expired one gets `401`. The backend compares tokens in constant time.
- The database console keeps its own login and stays outside the token check (ADR-007, ADR-015).

**Rationale:**

- Created per start and kept in memory, the token has nothing on disk to steal and nothing to rotate, like the certificate.
- The backend checks the token, so it creates it, and the handover of ADR-003 already exists for exactly this.
- A token in a header does everything a CSRF token would (ADR-007), so one token covers both.

**Consequences, accepted:**

- Every request the generated clients send now has a header that is not CORS-safelisted, so every one of them is preflighted. The backend
  lets the browser cache preflight results.
- A program without a token reads nothing anymore.

## ADR-009: Authorization is on unless an opt-out switch is exactly `false`

**Status:** ACCEPTED

**Context:** TraQuity's token is handed to the Electron app and `ng serve` runs the frontend in a normal browser without it. The backend is
started separately there, often from the IDE, so the frontend is unable to receive the TraQuity-internal token.

**Decision:**

- `traquity.security.authorization.enabled` switches the token check. It is on when not set, or set to anything but exactly `false`.
- The development profiles set it to `false`; no shipped configuration does.
- Switched off, the backend creates no token for TraQuity, hands none over, and serves every request without looking at a token.
- Registration requests and access requests work whether the switch is on or off, so they can be tried in development. Their proofs are
  checked the same way in both cases.
- `ng serve` sends no token.

**Rationale:** The switch cannot silently weaken a packaged app. No shipped file can guarantee the check is on; the guarantee comes from
ADR-008: a backend that hands over no token is never trusted.

**Alternatives declined:**

- Angular's development server adds the token to the API calls it forwards. That takes a second handover, from the backend to the
  development server, and a solution of its own for the WebSocket, whose token is in a message and not in a header (ADR-013).
- A fixed token in the development configuration. It needs no handover, but if that setting reached a packaged app, the app would start and
  run on a token everyone knows.

**Consequences, accepted:**

- Switching the check off through the user's config file or environment gets an app that does not start.
- Someone able to replace TraQuity's own files can remove the check and everything that relies on it. Nothing in the app can prevent that.
- `ng serve` never uses the token. A mistake in handing it over or sending it shows only in the Electron app.

## ADR-010: A third-party app is registered by its public key

**Status:** ACCEPTED

**Context:** A third-party app needs an identity that lasts beyond one run. A token the app presents would have to be sent on every run,
where a program on the backend's port collects it while TraQuity is closed. A signature proves possession of a key without sending it.

However, the third-party app is solely responsible for keeping its private key and session tokens secure. There is no way TraQuity can
enforce security here and allowing third-party apps to access TraQuity's API poses the risk of the credentials being lost or even allowing
a malicious app.

**Decision:**

- A third-party app creates an ECDSA P-256 key pair and keeps the private key itself. Its registration request holds a declared name, the
  public key and a registration request proof (ADR-011), made with that key.
- The backend admits registration requests only while the registration window is open. The user opens it in Settings, for a limited time.
  The first valid registration request closes it again. Outside it, a request gets `403` and raises no prompt.
- The declared name is at most 64 characters, holds no control or formatting characters, and differs from every registered name,
  ignoring letter case. A request breaking this gets `400` or `409` and raises no prompt.
- A public key is registered once per database. A request holding a registered key gets `409` and raises no prompt.
- TraQuity shows a prompt: the declared name, the verification code, and the permissions per area, all preset to `None`. The code is the
  first 40 bits of SHA-256 over a fixed label, the public key and the SHA-256 fingerprint of TraQuity's certificate, written as two groups
  of four base32 characters. The third party app should show the code it derives from its own key and the certificate it sees. However, what
  a third-party app does cannot be enforced, also users may choose to 'accept' without comparing.
- Accepting stores a generated third-party app id, the name, the public key and the permissions in the database. The app receives its id and
  a session for the current run. Rejecting stores nothing and returns `403`.
- A registration or access prompt left undecided closes after a time limit and returns the same `403` as a rejection. The app is not told
  whether the user rejected it or did not respond.
- Neither the registration prompt nor the access prompt opens with a focused button, so a key press meant for another field decides
  nothing.
- A registration belongs to the database it was made in.
- Removing an app deletes its registration and ends its session. The settings it stored belong to another domain, so the backend leaves them
  alone and TraQuity's UI deletes them with a separate request.

**Rationale:**

- Only a public key is stored. Reading the database yields nothing to authenticate with, and the private key never leaves the third-party
  app.
- With the registration window closed by default, no program can raise a prompt the user did not initiate. One request per opening ensures
  the user has to initiate every registration.
- One short code covers both risks of the open window. A program racing the user's app registers another key, and a program between app
  and TraQuity presents another certificate. Either way the codes differ. After registration, ADR-011's proof covers the second risk
  without the user.
- The backend generates the finished verification code, although display values are usually generated by the component that shows them. This
  keeps the cryptography in one place.
- Unique, plain names keep a prompt from passing off one app as another.
- The number of unused challenges, the lifetimes and the time limits are constants in the code. No profile, config file or environment
  variable changes them.
- The user's config file passes environment variables to the backend. As settings, the limits could be lifted by any program that is able to
  write that file.

**Consequences, accepted:**

- Integrators need key generation, signing and the code, all standard in every platform's crypto library.
- A program that keeps asking can win every opening. The codes then never match, and the user learns that something else is asking.
- An app that loses its private key registers again, after the user removed its old registration.
- How a third-party app keeps its private key and session token is outside TraQuity's control.
- The settings of a removed app stay in the database if the second request fails. No app reaches them, because every registration gets a new
  third-party app id. This requires that no id is ever used twice.

## ADR-011: A registered app proves itself every run by signing a challenge and the certificate it sees, and the user accepts it each run

**Status:** ACCEPTED

**Context:** No registered app has a session after a start until the user accepts its access request. TraQuity's certificate changes every
run, so an app cannot pin it ahead of time.

**Decision:**

- An app asks for a challenge: 256 random bits, single-use, valid for one minute. The backend keeps a fixed number of unused challenges and
  drops the oldest beyond that.
- A proof is an ECDSA signature with SHA-256 over a fixed label defining its purpose and version, the challenge and the SHA-256 fingerprint
  of the certificate the third-party app sees. A registration request proof does not pass as an access request proof, nor the other way
  round.
- An access request holds the app's public key, the challenge and the access request proof. The backend looks up the app by the key and
  checks the proof against that key and its own certificate's fingerprint. A failure returns `401` and raises no prompt, whether the key is
  unknown or the signature wrong.
- A valid access request raises a prompt showing the app's name and its permissions. The request waits for the decision. Several waiting
  requests show one prompt after the other.
- Accepting creates a session. Its token is 256 random bits, kept in memory only, tied to the app. It lasts for a fixed lifetime and at most
  until TraQuity quits. The app receives it together with its third-party app id. Rejecting returns `403` and creates no session.
- No response to a third-party app holds an expiry, neither the challenge's nor the token's.
- One access request per app waits at a time. Accepting a new one replaces the app's previous session.

**Rationale:**

- The proof names the certificate the app sees. An impostor collects a proof that works nowhere else, and a program relaying between app
  and TraQuity fails, because the real backend's fingerprint differs from the one the app saw. No secret is sent, and nobody has to compare
  anything by hand for this.
- The public key identifies an app in every database it is registered in. A third-party app id differs per database, and an app cannot know
  which database is open. With the id returned next to the token, an app keeps nothing but its private key.
- The label keeps a proof made for one purpose from being used for another.
- A random token kept in memory is revoked by deleting it, and permissions are looked up on every request. A signed token would stay valid
  until it expires, unless a list of revoked tokens was kept.
- Bounded challenges keep the one endpoint anybody may call from filling the backend's memory.
- An expiry would promise more than TraQuity can keep. A session can end early at any time: the user ends it, TraQuity quits. Also when
  another database is opened, this results in a fresh key pair and certificate. An app has to handle `401` anyway, and that covers the
  expiration, too.

**Consequences, accepted:**

- The user accepts every registered app once per run, and again after each lifetime.
- Integrators implement the challenge, the proof and trust on first use with a certificate kept for the run.
- A `401` on the certificate the third-party app keeps means that the session expired or the user ended it. The app may send another access
  request. When that returns `401`, too, it may send another registration request.
- After a restart of TraQuity or a database switch, the app gets no `401`: the backend presents a new certificate, making the connection
  fail before any response.
- A new certificate can also come from another program on TraQuity's port. That program gets no token and no proof that works at TraQuity,
  but it can pretend to accept a request and receive what the app then writes. Trust on first use cannot prevent that.

## ADR-012: Permissions are set per area, and admin and third-party access stay TraQuity's own

**Status:** ACCEPTED

**Context:** A third-party app should reach what the user grants and nothing more. Most apps only read, and some need a place to keep their
own settings.

**Decision:**

- Permissions are granted per area, as the specs divide the API: `Read` or `Read & Write`. An area without writing operations offers `Read`
  only. An area the user does not grant has no permission. Only the UI shows that as `None`.
- The configuration spec is two areas: Currencies, `Read` only, and Own Settings, `Read & Write` only. Own Settings reaches the client
  configuration under the app's own id, never another app's and never TraQuity's.
- `Read` covers `GET` and `HEAD`, `Read & Write` also `POST`, `PUT`, `PATCH` and `DELETE`.
- The admin operations and the third-party access operations accept TraQuity's token only, except the entry points.
- Each session keeps its app's permissions in memory, so checking a request never reads the database. Changing an app's permissions also
  changes them in its session, so the change takes effect on the next request.
- An area added later starts without a permission for every registered app.

**Rationale:** The areas the specs already draw are the ones a user can reason about. Mapping permissions to methods holds because no
state-changing operation uses `GET`.

**Consequences, accepted:**

- A state-changing `GET` would slip past `Read`. Never add one.
- A malformed request gets `400` whatever the permissions, because it is validated first. At that point no data is read or written. But it
  might offer an opportunity to exploit vulnerabilities in the validation code.
- Permissions decide which operations an app reaches, not which data a response embeds. A response of one area may include data of another,
  such as a holding naming its security.
- Some features of third-party apps may be broken if not all required permissions are granted. For example, allowing to read holdings
  without allowing to read portfolios may fail, since the third-party app needs to know which portfolios exist before querying their
  holdings.

## ADR-013: TraQuity learns about waiting requests over a WebSocket, authenticated by its first message

**Status:** ACCEPTED

**Context:** A request waiting for the user's decision must show in TraQuity the moment it arrives. Polling is no option.

**Decision:**

- TraQuity opens a WebSocket to its backend at `wss://127.0.0.1:23726`, the API's own port. It uses the same TLS settings, key pair and
  certificate as the API (ADR-002), and TraQuity trusts only that certificate for it (ADR-004). There is no
  unencrypted `ws://` listener.
- The socket's first message is TraQuity's token; the backend closes a socket whose first message is not, or that sends none within five
  seconds.
- With the token check switched off (ADR-009), the backend accepts the socket without a token.
- The backend accepts the handshake only from the allowed CORS origins, whether the token check is on or off.
- The backend sends a message when a request starts waiting for a decision and when it stops waiting. Decisions go back over the REST API.
  The message contains no data ([API ADR-015](./api.md#adr-015-the-api-serves-the-data-sockets-hint-to-updates)).

**Rationale:** A browser cannot set headers on a WebSocket handshake, and a token in the URL ends up in logs and history. The first message
keeps it out of both, and ADR-007 allows a message the page sends itself. CORS does not cover WebSockets, so the origin check is
the backend's own.

TraQuity sends the token only once the TLS connection stands, and the connection fails when the certificate is not the one its backend
handed over. A program on the backend's port never receives the token, and a program reading loopback traffic sees only encrypted data.

**Consequences, accepted:**

- OpenAPI cannot describe a WebSocket, so the specs do not list it. It is TraQuity's internal channel.
- The page's content security policy adds the socket's exact `wss://` address (ADR-004) and no `ws://` address.
- TraQuity reconnects when the socket drops. Messages sent in the meantime are lost.
- Third-party apps are unable to use the socket.

## ADR-014: Electron adds the token to the requests for logos

**Status:** ACCEPTED

**Context:** TraQuity shows security and portfolio logos by pointing an image element at the backend's address. An image element cannot
send a header.

**Decision:** Electron's main process adds the token to the requests image elements send for logos. It covers the two logo addresses of the
backend only. Every other request gets its token from the generated clients.

**Rationale:**

- Exempting the logo operations from the token check would let any program list which securities and portfolios exist.
- The main process receives the token from the backend anyway (ADR-008).
- Fetching every logo through the generated clients takes a cache of object addresses per entity, which the app has to fill, replace and
  free itself.

**Consequences, accepted:**

- The content security policy keeps the backend as an image source.
- The framed database console can trigger such a request too (ADR-007).

## ADR-015: The database console listens only while dev mode is on

**Status:** ACCEPTED

**Context:** The database console is H2's own application in a frame, with its own login, and does not send TraQuity's token. It listens for
the whole run, although the app only offers it while dev mode is on. Until then it is the one listener every program on the machine can
use.

**Decision:** The backend starts the console when dev mode is on at startup or is switched on, and stops it when dev mode is switched off.
Switching dev mode needs TraQuity's token (ADR-012). The console itself does not require the token.

**Rationale:**

- The console is available exactly when the user asks for it, and nothing can reach it the rest of the time.
- Electron could add the token to the console's requests, but that would gain next to nothing. The console gives access to the data only
  with the database password. A program that has the password and can read the database file can open the file, or a copy of it, with an H2
  process of its own. A program without the password gets no further in the console than with the file.

**Consequences, accepted:**

- While dev mode is on, the console remains a listener outside the token check, protected by the database password alone.
- A user who reached the console with a separate browser without dev mode can no longer do so. The app has never offered that.
