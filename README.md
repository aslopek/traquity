# TraQuity

![TraQuity — free and open source portfolio tracking app. See what your investments really earned!](./doc-assets/social-preview.png)

<p align="center">
  <a href="https://github.com/aslopek/traquity/releases/latest">
    <img alt="Latest release" src="https://img.shields.io/github/v/release/aslopek/traquity">
  </a>
  <a href="./LICENSE">
    <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
  </a>
  <img alt="Platforms: Windows, macOS, Linux" src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey">
</p>

<p align="center">
  <a href="https://github.com/aslopek/traquity/releases/latest"><strong>Download</strong></a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="./USER_MANUAL.md">User manual</a> ·
  <a href="./CHANGELOG.md">What's new</a>
</p>

## Features

- A selection of several what-if benchmarks that replay your real deposits into a savings account or any security you choose.
- Portfolio value over time, invested capital and XIRR, for one portfolio or several combined.
- Returns per holding down to each purchase lot, an allocation chart by sector, and a breakdown of the performance per holding.
- Dual Listings (such as Alphabet A and C share classes), or an ADR and its ordinary share, can be grouped into one holding. This helps you
  better understand your allocations.
- Dividends:
  - Upcoming dividends calendar
  - yield table for trailing twelve months and future estimates
  - barchart (monthly, quarterly, yearly)
- Daily prices from market data providers you set up with your own API key, and support for stock splits. On top of the pre-configured ones,
  you may also configure your own data sources or rely on monthly savings plans, as every transaction also acts as market data provider.
- A sell simulation that works through your purchase lots oldest first (FIFO) and shows what's left after taxes and fees. Partial exemptions
  such as Germany's "Teilfreistellung" are covered, too.
- Several currencies, converted with the European Central Bank's exchange rates.
- Wizards for CSV and PDF bulk transaction import.
- PDF imports are supported by locally-running AI.
- Your data stays on your computer in one encrypted file. There's no account, no cloud, no telemetry.

<p>
  <img src="./doc-assets/portfolio-holding-details-lots.png" alt="Purchase lots of a holding next to the Sell Simulation" width="49%">
  <img src="./doc-assets/portfolio-performance-benchmark.png" alt="A benchmark line next to the portfolio value curve" width="49%">
</p>
<p>
  <img src="./doc-assets/portfolio-holdings-list.png" alt="Holdings with their returns and income" width="49%">
  <img src="./doc-assets/portfolio-holdings-allocation.png" alt="Allocation donut chart" width="49%">
</p>
<p>
  <img src="./doc-assets/portfolio-holdings-allocation-grouped-by-sector.png" alt="Allocation donut with an outer ring of sectors"
    width="57%">
  <img src="./doc-assets/portfolio-sector-performance-breakdown.png" alt="Performance breakdown of the Technology sector" width="40%">
</p>

## Getting started

1. Download the archive for your platform from the [Releases page](https://github.com/aslopek/traquity/releases): Windows, macOS
   (Apple Silicon) and Linux are supported.
2. Unpack it wherever you want the app to live. There is no installer.
3. Start it. Windows and macOS need one extra step on the first launch, see below.
4. Choose where to create your database file and, optionally, a password. If you omit the password, your database file won't be encrypted.
   There is no password recovery. If no Java runtime is found, the same screen lets you pick one or download one.
5. Enter an API key for a price data source, add your securities, then record or import your transactions. The manual's
   [Quick start](./USER_MANUAL.md#quick-start-from-an-empty-database-to-first-numbers) walks through it. Everything else is in the
   [user manual](./USER_MANUAL.md). Hint: point an AI assistant of your choice to the manual for a smooth start into the app.

The builds are **not code-signed**, so Windows and macOS warn you on the first launch.

### Windows

SmartScreen shows *"Windows protected your PC"*. Choose **More info → Run anyway**.

### macOS

The first launch stops with *"Apple could not verify TraQuity is free of malware"*:

1. Choose **Done**.
2. Open **System Settings → Privacy & Security** and scroll down to the message that TraQuity was blocked.
3. Click **Open Anyway**, confirm with **Open Anyway** once more and authenticate with your password or Touch ID.

The button is there for about an hour after the blocked launch. From then on, the app opens without asking.

Put the app in your home directory, e.g. `~/Applications/TraQuity`, not in `/Applications`: a Java runtime the app downloads for you is
installed next to it. Keep it out of `~/traquity/`, which holds the app's configuration file and log.

<details>
<summary>Downloading from Terminal instead skips these steps</summary>

`curl` does not set the quarantine attribute that triggers the warning:

```shell
mkdir -p ~/Downloads/TraQuity && cd ~/Downloads/TraQuity
curl -fsSL https://api.github.com/repos/aslopek/traquity/releases/latest \
  | grep -o 'https://[^"]*macos-arm64\.zip' \
  | xargs curl -fL -o traquity-macos-arm64.zip
ditto -x -k traquity-macos-arm64.zip .
```

</details>

### Linux

Unpack the `.tar.gz` and run the `traquity` binary. There is no signature warning.

On Ubuntu 24.04 and its derivatives, the app may abort with *"The SUID sandbox helper binary was found, but is not configured correctly"*.
Ubuntu blocks the sandbox that Chromium wants to use unless the app has an AppArmor profile that allows it. Without a profile, Chromium
falls back to an older sandbox that fails. Add a profile for TraQuity once, inside the unpacked directory:

```shell
sudo tee /etc/apparmor.d/traquity > /dev/null << EOF
abi <abi/4.0>,
include <tunables/global>

profile traquity "$PWD/traquity" flags=(unconfined) {
  userns,
}
EOF
sudo apparmor_parser -r /etc/apparmor.d/traquity
```

The profile lifts Ubuntu's restriction for whatever runs from that path. An update keeps the path, so the profile survives it. After moving
the app, run the commands again in the new directory. If you fixed the error earlier by changing the owner of `chrome-sandbox`, the first
automatic update undoes that fix: set up the profile instead.

Starting the app with `--no-sandbox` also silences the message, but it turns off the sandbox that isolates the files you import.

### Updates

The update button in the app's header shows the release notes and downloads the new archive, after checking it against GitHub's signed
attestation of the release. TraQuity unpacks it and replaces itself when it closes, or right away with **Restart Now to update**. An archive
downloaded this way triggers no SmartScreen or Gatekeeper warning. See [Updating TraQuity](./USER_MANUAL.md#updating-traquity).

### Build from source

Prerequisites: Java 25.0.5 or a later update of Java 25, Maven 3.9+, Node.js 24.

```shell
git clone https://github.com/aslopek/traquity.git
cd traquity/traquity-server-spring
mvn clean package
cd ../traquity-client-angular
npm ci
npm run build
npm run electron:pack
```

For development, run the backend directly (`mvn spring-boot:run -Dspring-boot.run.profiles=dev`) and the frontend via `npm run serve` on
`http://localhost:4200`. Its development server forwards the API calls to the backend over HTTPS and accepts the backend's certificate,
which a browser would refuse. The database console is not forwarded: to use it in the browser, turn on **Enable Dev Mode** in the settings,
open `https://127.0.0.1:29232` and accept the certificate after every start of the backend. API changes start in `traquity-api`; both sides
regenerate their clients/delegates from the specs (`npm run generate` / `mvn generate-sources`). See `LLM.md` for the full development
workflow.

## How it's built

An OpenAPI-first monorepo with three parts:

| Part                      | Role                                                                                 |
|---------------------------|--------------------------------------------------------------------------------------|
| `traquity-api`            | OpenAPI 3 specs — the single source of truth for every HTTP API, one spec per domain |
| `traquity-client-angular` | Angular + NgRx frontend, packaged as the Electron desktop app                        |
| `traquity-server-spring`  | Spring Boot (Java 25) backend, bundled into the desktop app as `backend.jar`         |

The Electron shell spawns the Spring Boot backend as a local child process on `127.0.0.1:23726` and points the Angular UI at it. Data lives
in an (encrypted) H2 file, schema-managed by Liquibase. While dev mode is on, the backend serves H2's web console over HTTPS on
`127.0.0.1:29232`.

The two port numbers are the birthdays of my grandparents, July 23, 1926 and February 29, 1932, and are named in their honor.

Important architectural decisions are recorded in the [Architecture Decision Records](./architecture/adr.md).

### Organized by domain, end to end

The HTTP surface is split into one OpenAPI spec per domain (`portfolio`, `portfolio-transaction`, `security`, …), and that split runs
through the whole stack: one backend package per domain, each a vertical slice from controller to entity with its own MapStruct mapper, and
one NgRx store slice and feature folder per domain in the frontend. Domains share no internals.

That costs some repeated mapping code: any domain can be read and changed end to end without shared classes coupling it tightly to the rest.
Client and server both generate their API layer from the same specs, so they cannot drift apart on request and response shapes.

### Testing

- **Backend:** one integration test class per endpoint (e.g. `CreateTransactionTest`), driving the real Spring context, services and H2
  database through MockMvc. Only third-party calls such as the ECB exchange rates are stubbed.
- **Angular:** Jest tests for the logic layer: NgRx reducers, selectors and effects, Signal Stores and pipes. Effects are tested with
  marbles (`TestScheduler`), so timing and cancellation, e.g. a `switchMap` dropping an in-flight request, are asserted instead of assumed.
- **Electron main process:** every module with logic takes its I/O as arguments, so it is unit-tested without booting Electron.
- **Not covered:** components and templates have no specs, because logic is kept out of them by design. The packaged app is not tested
  automatically.

## Security model

TraQuity is a **single-user local desktop application**: one machine, one person, nothing exposed to a network. Its security model is built
on that. The reasoning behind each decision lives in the [security ADRs](./architecture/security.md).

- **The database:** one AES-encrypted H2 file. The password is never stored and cannot be recovered. The config file, written with mode
  `0600`, keeps an scrypt hash per database so the unlock screen can flag a mistyped password before the file is opened. That hash is
  recorded only after the password actually opened the database.
- **The password handover:** the password reaches the backend as the first line of its standard input, and the buffer is zeroed after
  writing. It never goes into the environment, which other processes can read on common systems. Closing the stream asks the backend to shut
  down.
- **The backend:** binds to `127.0.0.1` only and serves its API and the database console over HTTPS only, both on one key pair and a
  self-signed certificate it creates on every start and keeps in memory. It accepts TLS 1.3 with a post-quantum key exchange and AES-256,
  nothing older. The app trusts exactly the certificate its backend handed over, only for the backend's own addresses and only until that
  backend ends. CORS allows two origins: the packaged app's `file://` document and the local dev server. API responses forbid being embedded
  in a frame. Every API request needs a token of 256 random bits. The backend creates it on every start, keeps it in memory and hands it
  over to the app before opening the database. The app sends it to its own backend only and never logs or stores it. A backend that hands
  over no token is not trusted. The database console has its own login and listens only while dev mode is on. CSRF protection is off, argued
  in full in [Security ADR-007](./architecture/security.md).
- **The desktop shell:** a sandboxed renderer with context isolation and without Node integration. Its only way to the main process is a
  preload bridge of named IPC channels, each checking the sender and validating its payload with a length-bounded zod schema. The window
  cannot navigate away from its document, refuses webviews and every permission request, and hands only `http:` and `https:` links to the
  operating system, and none that lead back to this machine. A restrictive CSP applies, which allows the addresses of the backend and the
  database console and no other local port. DevTools are off. Electron fuses disable `RunAsNode`, `NODE_OPTIONS` and `--inspect` in the
  binary itself and load the app only from its asar.
- **Spawning Java:** the JVM path comes from a config file or a file dialog, so it is treated as untrusted input: an absolute path to
  `java`/`java.exe` only, no shell, an argument vector, a timeout, a byte budget for its output and an environment stripped of
  `JAVA_TOOL_OPTIONS`, `LD_PRELOAD`, `DYLD_INSERT_LIBRARIES` and similar. A downloaded JDK is verified against Amazon Corretto's pinned
  OpenPGP key before anything is extracted.
- **Refusing to start:** with `NODE_TLS_REJECT_UNAUTHORIZED` set to anything but `1`, the app starts into a screen that explains the
  variable, and spawns no backend.

These trade-offs make `traquity-server-spring` **not suitable as a hosted service as-is**. That would need at least user accounts,
per-tenant data isolation, a certificate clients can verify, a network exposure policy, no H2 console (better: another database), secrets
management, rate limiting, audit logging and a data provider for end-of-day prices and dividend announcements that permits the usage of such
data in a hosted SaaS environment.

## Code Ownership and Use of AI

I started this project in 2023, combining my passion for software engineering and the stock market with the goal of mastering Angular. Since
then, this project has come a long way. AI tools are part of my workflow to make decisions faster and implement with less friction.

However, despite leveraging AI, every architectural decision and every single line of code in this project remains my sole responsibility. I
take full ownership of the project. I use AI as a collaborative partner to:

- Translate ideas into concrete architectural requirements, epics, issues and acceptance criteria
- Derive implementation plans
- Support with complex refactorings, code reviews or drafting an implementation

No AI-generated output - whether it's an acceptance criterion, an architectural decision or a line of code - is committed into this
repository without personal review. New features are the result of an ongoing "discussion" with the AI; sometimes its arguments win me over,
and sometimes mine prevail.

For more information on how AI is leveraged in this repository, view the `LLM.md` files in this repository.

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for notable changes.

## Contributing

Feature requests and bug reports are welcome as GitHub issues; pull requests are not accepted — see [CONTRIBUTING.md](./CONTRIBUTING.md).

Please refer to [SECURITY.md](./SECURITY.md) for guidance on how to report vulnerabilities.

## License

MIT — see [LICENSE](./LICENSE). The "TraQuity" name and logo files are excluded from the license;
see [NOTICE](./NOTICE). Third-party attributions are shown in the app's
About dialog.
