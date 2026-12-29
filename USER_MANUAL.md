# TraQuity User Manual

TraQuity is a free and opensource desktop application for tracking investment portfolios. It records portfolios, transactions, dividends and
securities in a single encrypted database file on your own machine. There is no account and no cloud storage. The only outgoing network
traffic is the market data you configure yourself, the European Central Bank exchange rates, an update check against GitHub, and — if you
ask for them — a Java runtime download, an AI model download and an update download.

This manual is written to be read both by people and by language models answering questions about TraQuity. Every section states facts in
short sentences, names buttons and screens exactly as the app labels them, and avoids relying on context from other sections.

## Contents

- [Quick reference](#quick-reference)
- [Installation](#installation)
- [Updating TraQuity](#updating-traquity)
- [What happens when the app starts](#what-happens-when-the-app-starts)
- [Privacy: what leaves your computer](#privacy-what-leaves-your-computer)
- [The configuration screen](#the-configuration-screen)
- [The unlock screen](#the-unlock-screen)
- [Your database](#your-database)
- [The configuration file](#the-configuration-file)
- [The Java runtime](#the-java-runtime)
- [Quick start: from an empty database to first numbers](#quick-start-from-an-empty-database-to-first-numbers)
- [Working with portfolios](#working-with-portfolios)
- [Recording transactions](#recording-transactions)
- [Managing securities](#managing-securities)
- [Market data sources](#market-data-sources)
- [AI features](#ai-features)
- [A tour of the screens](#a-tour-of-the-screens)
- [Currency conversion](#currency-conversion)
- [Understanding your performance numbers](#understanding-your-performance-numbers)
- [Dev mode and direct database access](#dev-mode-and-direct-database-access)
- [Troubleshooting](#troubleshooting)

## Quick reference

| Item                    | Value                                                                                                                     |
|-------------------------|---------------------------------------------------------------------------------------------------------------------------|
| Database file           | One AES-encrypted [H2](https://h2database.com) file, `<name>.mv.db`, at a path you choose                                 |
| Database password       | Chosen when the database is created; there is **no recovery**                                                             |
| Configuration file      | `traquity.config.json` in a `traquity` folder in your home directory, e.g. `C:\Users\<you>\traquity\traquity.config.json` |
| Log file                | `traquity.log` next to it, deleted and rewritten on every start                                                           |
| Update signing metadata | `tuf/` in the same `traquity` folder: GitHub's signing metadata for update downloads, safe to delete                      |
| Managed Java runtime    | `java/` in the app's working directory (only if you choose the download); an update deletes it unless you keep it         |
| Downloaded AI model     | A folder you pick per download (only if you choose to download one)                                                       |
| AI prompt overrides     | `ai/prompts/` in the same `traquity` folder (only if you create them)                                                     |
| Backend port            | `127.0.0.1:23726`                                                                                                         |
| H2 console port         | `127.0.0.1:29232` (only while dev mode is on)                                                                             |
| Required runtime        | Java 25.0.5 or a later update of Java 25 (any distribution) — configured, on the `PATH`, or downloaded by the app         |
| Supported platforms     | Windows x64, macOS Apple Silicon, Linux x64                                                                               |

## Installation

Download the archive for your platform from the [GitHub Releases page](https://github.com/aslopek/traquity/releases) and unpack it. The
archive contains the complete application directory; there is no installer to run.

The builds are not code-signed, so Windows and macOS both warn about them on first launch. On macOS, the first launch stops with *"Apple
could not verify TraQuity is free of malware"*. To open the app:

1. Choose **Done**.
2. Open **System Settings → Privacy & Security** and scroll down to the message that TraQuity was blocked.
3. Click **Open Anyway**, confirm with **Open Anyway** once more and authenticate with your password or Touch ID.

The button is there for about an hour after the blocked launch. From then on, the app opens without asking. The
[Getting started](./README.md#getting-started) section of the README explains the Windows warning and where to put the app on macOS.

TraQuity needs a Java 25 runtime to run its backend. You do not have to install one beforehand: if none is found, the app opens its
configuration screen, where you can point it at an existing runtime or download one. See [The Java runtime](#the-java-runtime).

## Updating TraQuity

TraQuity asks GitHub for its latest release once each time the app opens. When that release is newer than the running version, the header
shows an update button with the tooltip `Update available: <version>`. Click it to see what's new, then click `Update`. TraQuity downloads,
checks and unpacks the update. You may continue using the app during that time. Upon completion, the header shows `Restart Now to update`,
which closes TraQuity and starts the new version right away. If you do not click it, the update installs whenever TraQuity closes, and the
new version starts the next time you open it.

Installing deletes everything in the app directory (`TraQuity.app` on macOS) and puts the new version there. The folder around the app
directory must be writable for that. If you downloaded a Java runtime through TraQuity, the dialog offers `Keep the Java runtime managed by
TraQuity`. Unticked, the runtime is deleted, and the next start asks about Java again.

We strongly recommend to keep that checkbox unticked. That way, TraQuity will offer you the download again. This ensures with every update
of TraQuity, you also get the latest Java runtime.

While a download is active, all download buttons throughout the app are disabled.

The updater creates a `~/traquity/tuf` cache directory which can be safely deleted at any time.

## What happens when the app starts

The window opens immediately and then shows one of four screens. Which one it is depends on the checks below, evaluated in this order:

| # | Condition                                                                        | Screen shown         |
|---|----------------------------------------------------------------------------------|----------------------|
| 1 | `NODE_TLS_REJECT_UNAUTHORIZED` is set to anything other than `1`                 | TLS warning screen   |
| 2 | `traquity.config.json` is missing or cannot be read                              | Configuration        |
| 3 | The previous session asked for the configuration screen (Settings action)        | Configuration        |
| 4 | The configuration file names no database                                         | Configuration        |
| 5 | No usable Java runtime could be resolved                                         | Configuration        |
| 6 | The selected database is recorded as having no password                          | Splash, then the app |
| 7 | Anything else (a remembered password, or a database the app knows nothing about) | Unlock               |

The backend is started only after that screen is done with — from the unlock screen, from the configuration screen, or immediately in
case 6. While the backend boots, the splash screen is shown. Once the backend answers and the portfolios are loaded, the normal app appears.

The TLS warning screen (case 1) is a refusal, not a prompt. TraQuity downloads files over HTTPS and relies on certificate verification, so
with verification disabled it starts nothing at all: no backend, no database access. Unset `NODE_TLS_REJECT_UNAUTHORIZED` or set it to `1`,
then start the app again.

## Privacy: what leaves your computer

TraQuity keeps everything in one encrypted database file on your computer. There is no account, no cloud sync, no telemetry, no analytics
and no crash reporting, and no font or icon is fetched at runtime. The full, current text is in the app: open the About dialog (the `ⓘ`
button, in the header and in the top right corner of the unlock and configuration screens) and select the `Transparency` tab.

What the app sends, and when:

| Recipient                             | When                                           | What it reveals                               |
|---------------------------------------|------------------------------------------------|-----------------------------------------------|
| GitHub (`api.github.com`)             | automatically, once each time the app opens    | nothing of yours; asks for the latest release |
| GitHub (`api.github.com`)             | only when you start an update download         | nothing of yours; the archive's attestation   |
| GitHub (`github.com`)                 | only when you start an update download         | nothing of yours; the release archive         |
| GitHub (`tuf-repo.github.com`)        | only when you start an update download         | nothing of yours; GitHub's signing roots      |
| European Central Bank                 | automatically, on every backend start          | nothing of yours; the daily rates file        |
| the market data sources you configure | on every backend start, and on a manual update | the symbol/ISIN and the API key in your URL   |
| Amazon Corretto (`corretto.aws`)      | only when you start the Java download          | nothing of yours                              |
| Hugging Face (`huggingface.co`)       | only when you start an AI model download       | nothing of yours; the model file              |

Links you click — the GitHub button, the package links in the About dialog, the Corretto FAQ link — open in your default browser, which
makes those requests instead of the app.

The market data row is the only one that says anything about your portfolio, and it is the one you control: no request is made until you
enter an API key and assign a source to a security, and deleting or deactivating a source stops it. The provider's own terms and privacy
policy apply to what it does with what it receives.

Hugging Face is only contacted for downloading GGUF files. The AI features themselves run on your computer. See [AI features](#ai-features).

## The configuration screen

The configuration screen is where the database and the Java runtime are chosen. It is one screen with two sections and two finish buttons.
Nothing is written until a finish button is pressed, except where noted below.

![The configuration screen with its Database and Java sections](./doc-assets/configuration-screen.png)

You reach it in five ways: on a first run, after an unreadable configuration file, when the configuration names no database, when Java
cannot be resolved, and through **Settings → Database → Restart & configure database…**.

### Notices at the top

- **`traquity.config.json` could not be read** — the file is invalid JSON or violates the expected structure. It is left on disk exactly as
  it is, so you can still repair it by hand. The screen names the log file that records the reason.
- **`<file>` could not be opened** — the previous backend start failed for that database file. The screen names the file, its directory and
  the log file.

### Database section

The section header shows the currently selected database: its file name, its directory, and one of these states:

| State shown                                      | Meaning                                                                      |
|--------------------------------------------------|------------------------------------------------------------------------------|
| `new file, created on first start`               | You chose **Create new…**; the file is created when the backend first starts |
| `password remembered`                            | The app has a stored hash for this file and verifies your input against it   |
| `no password`                                    | The app recorded this file as unprotected and never asks for a password      |
| `existing file · its password is asked on start` | The app knows nothing about this file's password yet                         |

Controls:

- **Known databases** — a dropdown of every database the app has a recorded password state for. Selecting one switches to it.
- **Use existing…** — a native file dialog for picking an existing `.mv.db` file.
- **Create new…** — a native save dialog for naming a new database file. Choosing this reveals a **Password** and a **Confirm password**
  field, plus a visibility toggle.
  - The two fields must match, otherwise the screen shows *The confirmation does not match the password.* and refuses to finish.
  - Leaving both empty is allowed and warns *Leave both empty and this database will be accessible without a password.*
  - The password is applied when the file is created, on the next backend start.
- **Re-verify the password on next start** — discards what the app remembers about the selected database's password, so it is asked for
  again and the database file itself decides. This is the one control that writes immediately, and it is not undone by **Discard & start**.
  Use it after changing the file's password outside the app, for example with H2's own tools.

### Java section

The Java section is described in [The Java runtime](#the-java-runtime).

### Finishing

- **Save & start** — writes the changes of both sections in a single write to `traquity.config.json`, then continues the startup. It is
  enabled only when the database selection and the Java selection are both valid.
- **Discard & start** — writes nothing and continues with the configuration as it was. It is disabled on a true first run, because there is
  no previous configuration to continue with. Closing the window quits the app.

What follows the finish depends on the selected database:

- A database you just created with a password: the backend starts with that password.
- A database recorded as having no password: the backend starts without one.
- Anything else: the unlock screen, because only the database file can prove its password.

## The unlock screen

The unlock screen asks for the password of the selected database. It shows the file name and the full path of the file it is asking about.

![The unlock screen for a database file](./doc-assets/unlock-database.png)

- **Password** — the input, with an eye icon that toggles visibility.
- **OK** — starts the backend with the typed password. For a database whose password the app has remembered, `OK` stays disabled until the
  input matches the stored hash; that comparison happens locally and never touches the database file. For a database the app knows nothing
  about, `OK` is enabled right away and the database file itself decides.
- **Cancel** — quits the app.
- **Use a different database…** — opens the [configuration screen](#the-configuration-screen).
- **ⓘ**, in the top right corner — opens the About dialog, including the
  [transparency note](#privacy-what-leaves-your-computer). The configuration screen carries the same button. The third-party licenses of the
  backend are missing there, because at that point no backend is running yet.
- Pressing `Enter` in the password field is the same as pressing `OK`.

If the backend fails to start, the screen shows *wrong password or corrupted database* and you can try again. If the app had remembered a
password and the start still failed, you land on the configuration screen instead: something about the file changed, and the stored hash is
no longer the right thing to compare against.

## Your database

Everything you enter is stored in a single AES-encrypted H2 database file. You pick the location and the name in the configuration screen.
The `.mv.db` extension is added by the database engine; TraQuity refers to the file by its path *without* that extension internally.

### The password

- The password is fixed when the database file is created. It encrypts the file itself.
- **There is no recovery.** If you lose the password, the data in the file is gone. No support, no reset, no backdoor.
- An empty password is a valid choice and means the file is unprotected: anyone with access to the file can open it.
- The password is never stored anywhere in plain text. What the app stores is an scrypt salt and hash in
  `traquity.config.json`, and only to answer "is this the password you typed last time" without touching the file. A database with no
  password is stored as an explicit `passwordless` marker instead.
- That record is written only after a backend start has actually succeeded with that password, because only then is it proven the password
  decrypts the file. A failed start never deletes a record.
- The password reaches the backend over the backend process's standard input, which is closed immediately afterwards. It is deliberately
  not passed as an environment variable, since environment blocks are readable by other processes of the same user for the lifetime of the
  process.

### Third-party access while the app runs

While TraQuity runs, its backend listens on `127.0.0.1:23726`. Every request to that HTTPS API needs a token. The backend creates a new one
on every start and hands it over to the app only. The token is never written to a file. Other software running on your machine can read or
change your data through the API only if you accept it, see [Registering a third-party app](#registering-a-third-party-app).

The database console on `127.0.0.1:29232` runs only while [dev mode](#dev-mode-and-direct-database-access) is on. It needs no token. It has
its own login, which requires the password of your database. If your database has no password, other software running on your machine can
open it through the console while dev mode is on.

The connection is encrypted with a certificate the backend creates on every start. Browsers and other programs do not trust it by default.
A program that connects needs a TLS library that supports the post-quantum key exchange `X25519MLKEM768`.

### Registering a third-party app

The security measures of TraQuity prevent any other tools from connecting to it. To give you both maximum security, but also freedom to
deal with your data in any way you want, you can therefore register third-party apps and grant them access to your data on a read and write
basis:

1. Open **Settings → Third-Party Apps** and press **Allow a New App**. This opens the registration window: new apps can register for the
   next two minutes. **Stop Allowing** closes it early.
2. Initiate the registration in the third-party app.
3. TraQuity shows the app's registration request. Compare the verification code with the one the app shows.
4. Choose the app's permissions. Every area starts with `None`, which gives the app no access to it. `Read` lets the app read the data of
   the area. `Read & Write` also lets it create, change and delete data. `Own Settings` is a place where the app stores settings of its
   own. It never reaches the settings of TraQuity or of other apps.
5. Press **Accept** to register the app. The button becomes available after three seconds to prevent accidentally accepting a third-party
   app. Press **Reject** if you did not initiate any third-party app registration or if the codes do not match.

Different codes mean that another program sent the registration request or sits between the app and TraQuity, enabling it to steal your
data and database password.

The first valid registration request closes the registration window, so you accept one app at a time. If you do not decide within two
minutes, the registration request is rejected then. The registration window closes automatically after two minutes.

**Third-Party Apps** lists every registered app with its permissions. It also shows the fingerprint of the certificate TraQuity uses to
secure its connection to the third-party apps. An app that shows the certificate it trusts must show the same fingerprint.

### Moving the database

**Before you start:** TraQuity does not report a missing database file as an error. If it is started against a path where no file exists, a
new, empty database is created there. So change the path *before* letting the app start against the old one.

1. Quit TraQuity.
2. Move the `.mv.db` file to its new location. Renaming it is fine; keep the `.mv.db` extension.
3. Either edit `env.TQ_DB_FILE_PATH` in `traquity.config.json` to the new path **without** the `.mv.db` extension and start the app, or
   start the app and, on the unlock screen, choose **Use a different database…** without entering a password.
4. If you took the second route: in the configuration screen, press **Use existing…**, pick the file at its new location, and press
   **Save & start**.

The `auth` entry of the old path stays behind and can be deleted from the configuration file. The new path is asked for its password once
and remembered afterwards.

If you did start the app against the old path and now look at an empty database: quit, delete the newly created empty `.mv.db` file at the
old path, and repeat the steps above. Your data is untouched in the file you moved.

### Using several databases

You can keep any number of databases, for example your real one and a playground. Switch between them in the configuration screen: the
**Known databases** dropdown lists the ones the app has a password record for, and **Use existing…** reaches any other file. **Create new…**
starts an empty one, encrypted with the password you define there.

To switch databases while the app is running, use **Settings → Database → Restart & configure database…**. The app restarts
into the configuration screen.

### Backups

Quit the app and copy the `.mv.db` file somewhere safe. That single file is your complete database. Restoring means copying it back, or
pointing TraQuity at the copy via **Use existing…**.

### Changing the password (advanced)

There is no built-in way to change the password of an existing database. Use H2's `ChangeFileEncryption` tool with an H2 jar matching the
bundled version (currently 2.4.x), **after making a backup**:

```shell
java -cp h2-2.4.240.jar org.h2.tools.ChangeFileEncryption -dir <folder> -db <name> -cipher \
AES -decrypt <oldPassword> -encrypt <newPassword>
```

Switching from "no password" to "password" (or the other way round) is the same operation with one side left empty.

Afterwards, start TraQuity, open the configuration screen and press **Re-verify the password on next start** for that database. Otherwise
the app still compares your input against the hash of the old password.

## The configuration file

Startup settings live in `traquity.config.json`, in a `traquity` folder in your home directory (e.g. `C:\Users\<you>\traquity\` on
Windows). TraQuity writes it with owner-only permissions. It is read once at start; edits made while the app runs are overwritten by the
next write. `traquity.log` (see [Troubleshooting](#troubleshooting)) lives in the same folder.

```json
{
  "env": {
    "TQ_DB_FILE_PATH": "C:\\Users\\you\\traquity\\traquity"
  },
  "auth": {
    "C:\\Users\\you\\traquity\\traquity": {
      "scrypt": {
        "salt": "<base64>",
        "hash": "<base64>",
        "cost": 16384,
        "blockSize": 8,
        "parallelization": 1
      }
    },
    "D:\\backup\\traquity-test": {
      "passwordless": true
    }
  },
  "java": {
    "path": null,
    "signature": null
  },
  "ai": {
    "confirmedNotice": "<base64>",
    "models": {
      "qwen-4b": {
        "path": "D:\\models\\Qwen_Qwen3.5-4B-Q4_K_M.gguf",
        "active": true
      }
    }
  }
}
```

| Key                    | Meaning                                                                                                 |
|------------------------|---------------------------------------------------------------------------------------------------------|
| `env`                  | Environment variables handed to the backend process                                                     |
| `env.TQ_DB_FILE_PATH`  | The database file path **without** the `.mv.db` extension — this is the database the app starts against |
| `auth`                 | One entry per database path: either an `scrypt` record or `{"passwordless": true}`                      |
| `java.path`            | Absolute path of a `java` binary to use, or `null` to resolve `java` from the `PATH`                    |
| `java.signature`       | Set by the app for a runtime it downloaded itself; `null` for a picked or automatically resolved one    |
| `configureOnNextStart` | Written by the Settings action, consumed and removed at the next start                                  |
| `ai.confirmedNotice`   | Records that you confirmed the AI notice                                                                |
| `ai.models`            | One entry per downloaded model: where its file is, and whether it is the active one                     |

Notes:

- On Windows, write paths with escaped backslashes (`C:\\data\\traquity`) or with forward slashes (`C:/data/traquity`).
- A database with no `auth` entry is treated as "password state unknown": the unlock screen asks, and the entry is written once a start
  succeeds.
- A single malformed `auth` entry only makes *that* database ask again. It does not invalidate the rest of the file.
- The same holds for `ai.models`: each entry is checked on its own, and one whose file is no longer on disk reads as "not downloaded".
- Setting `TQ_DB_FILE_PASSWORD` in the `env` block has no effect. That variable, along with a handful of JVM and dynamic-linker variables,
  is stripped from the environment of every Java process the app spawns.
- If the file cannot be read at all, it is left untouched and the app starts into the configuration screen. The reason is written to
  `traquity.log`.

## The Java runtime

TraQuity's backend is a Java program and needs Java 25.0.5 or a later update of Java 25. Earlier builds lack the post-quantum key exchange
the backend secures its connections with. Without this capability, the backend does not start. The app resolves a runtime in this order at
every start:

1. `java.path` from the configuration file, if it points at a runnable `java` binary.
2. `java` from the `PATH`.
3. Neither works: the app opens the configuration screen with the Java section carrying the error.

A `java.path` that stopped working — an in-place JDK upgrade, a moved directory — therefore does not stop the app as long as the `PATH`
provides a working runtime. The configuration screen still reports it as an error, because it verifies the literal setting rather than the
fallback.

The **Java** section of the configuration screen shows the verification result at the top: on success the `java -version` output and the
path of the binary, on failure the error. Below it are three options:

- **Automatic** — resolve `java` from the `PATH`.
- **Custom path…** — opens a native dialog to pick a JDK/JRE home directory or the `java` binary itself. The pick is verified by actually
  running it, and a runtime that does not run is reported instead of being saved.
- **Download Corretto** — downloads Amazon Corretto, roughly 200 MiB. A note about its license (GNU GPL v2 with the Classpath Exception)
  appears first, with **Download** and **Cancel**; the download then reports progress, speed and remaining time.

About the download:

- Available for Windows x64, macOS Apple Silicon and Linux x64.
- The archive's signature is verified against Amazon's release signing key before anything is extracted. A failed verification is a failed
  download, and whatever runtime was there before is left untouched.
- It is installed into a `java` directory in the app's working directory. On macOS that is the directory holding the `.app` bundle; on
  Windows and Linux it is the directory the app was started from, which is the app's own directory when it is launched from a file manager.
  Keeping the runtime next to the app means deleting the app also removes the runtime it downloaded. This forces most users when updating
  the app to also load the latest Corretto, thus mitigating the risk of having an outdated version with security issues.
- A repeated download replaces the previous one rather than adding a second copy.
- Like every other change on this screen, the downloaded runtime is only put to use by **Save & start**. Pressing **Discard & start** right
  after a download leaves those ~200 MiB on disk unused.

## Quick start: from an empty database to first numbers

1. Enter your API key for one of the preconfigured price data sources, or add a data source of your own — see
   [Market data sources](#market-data-sources).
2. Add the securities you own — see [Managing securities](#managing-securities). A fresh database already contains a few examples; edit
   or delete them freely. As an alternative, the transaction CSV import is capable of automatically importing unknown securities.
3. Create a portfolio and record your transactions — see [Working with portfolios](#working-with-portfolios) and
   [Recording transactions](#recording-transactions). With many transactions, import a CSV from your broker and let the import create the
   missing securities,
   instead of adding each security by hand first.
4. If you haven't done so, configure the historical security price in the 'Securities' screen.
5. Look at the numbers — see [A tour of the screens](#a-tour-of-the-screens) and
   [Understanding your performance numbers](#understanding-your-performance-numbers).

Prices, dividend announcements and ECB exchange rates are refreshed automatically each time the app starts.

After starting, it may be necessary to change the portfolio selection as a workaround to reload the portfolios with the latest market data.

## Working with portfolios

A portfolio has a name, a currency, an optional logo, and the transactions recorded in it. You can create any number of them.

### Creating a portfolio

1. Open the **Portfolios** page.
2. Press the **+** button next to the **Portfolio** dropdown in the header.
3. Enter a name, pick the currency, and press **Create**.

The currency is the portfolio's currency: every transaction amount is entered in it, and every figure the portfolio's tabs show is expressed
in it. A security priced in another currency is converted when the value of its holding is computed (see [Currency
conversion](#currency-conversion)), so a portfolio may hold securities from any market. To delete a portfolio, select it and press the bin
button next to the dropdown.

### Selecting one or several portfolios

The **Portfolio** dropdown in the header selects which portfolio the page shows. It allows several portfolios at once, and then the
Holdings, Dividends and Performance tabs treat them as a single merged portfolio.

Four rules govern the selection:

- The dropdown is disabled while only one portfolio exists — there is nothing to switch to.
- Portfolios are grouped by currency. Selecting a portfolio of a **different** currency replaces the selection instead of extending it:
  portfolios of different currencies cannot be merged, because there is no meaningful common value.
- Clicking the only selected portfolio does not deselect it. A page without a portfolio has nothing to show, so the selection never becomes
  empty.
- On the **Transactions** tab, multiple selection is switched off. Clicking another portfolio there replaces the selection.

### Why the Transactions tab is greyed out

**The Transactions tab is selectable only while exactly one portfolio is selected.** With several portfolios selected it is disabled, and
there is no merged transaction list.

A transaction belongs to exactly one portfolio, and every action on that tab — adding, importing, editing, deleting — has to name the
portfolio it applies to. Holdings, dividends and performance are aggregations, so merging several portfolios into one view is well-defined
there; a transaction list is not an aggregation, and a merged one would leave every action on it ambiguous.

To get to the tab, open the **Portfolio** dropdown and click a single portfolio. That reduces the selection to that one portfolio and
enables the tab.

### The four portfolio tabs

| Tab              | Shows                                                                             | Needs exactly one portfolio |
|------------------|-----------------------------------------------------------------------------------|-----------------------------|
| **Holdings**     | Current holdings, per-holding return, income, allocation chart, holding details   | no                          |
| **Dividends**    | Received dividends over time, per-security yield tables                           | no                          |
| **Performance**  | Portfolio value over time, KPI tiles, invested capital, XIRR, benchmarks          | no                          |
| **Transactions** | The transaction history, and the actions to add, import, edit and delete          | **yes**                     |

On the **Holdings** tab, a *Group by* control groups both the list and the chart by the sector kept in the security's details. Holdings
whose security has no sector fall into an `Others` group. Each group shows its name and its share of the portfolio, with the group's value
in the tooltip. The chosen grouping is remembered for the next start.

![Holdings tab: current holdings with per-holding returns and income](./doc-assets/portfolio-holdings-list.png)

![Holdings tab: the same list grouped by sector](./doc-assets/portfolio-holdings-list-grouped-by-sector.png)

![Holdings tab: allocation donut chart](./doc-assets/portfolio-holdings-allocation.png)

![Holdings tab: allocation donut with an outer ring of sector groups](./doc-assets/portfolio-holdings-allocation-grouped-by-sector.png)

The **Dividends** tab switches between a bar chart of the received dividends and a yield table with one row per holding that has paid
a dividend. **Payments per Year** is the holding's regular payment rhythm. **Estimated Payment per Year** extends its latest regular payment
over a year, and **Current Yield (estimated)** and **Yield on Cost (estimated)** put that estimate against the market value and the purchase
value. These columns stay empty for a holding without a regular payment rhythm: fewer than three regular payments, or no monthly, quarterly
or annual interval between them. **Dividends (TTM)** is what the holding paid over the last twelve months, up to and including today.
**Current Yield (TTM)** and **Yield on Cost (TTM)** put that amount against the same two values. All yields are per-year rates, and `∞`
marks a yield without a base to divide by, such as a purchase value of zero. **Include Special Dividends** changes the (TTM) columns only.
**Hide Absolute Values** hides **Estimated Payment per Year** and **Dividends (TTM)** and keeps the yields.

![Dividends tab: received dividends per month, grouped by year](./doc-assets/portfolio-dividends.png)

![Performance tab: portfolio value over time with KPI tiles](./doc-assets/portfolio-performance.png)

## Recording transactions

### Transaction types

| Type                 | Meaning                                                              |
|----------------------|----------------------------------------------------------------------|
| **Buy**              | Shares bought; increases the holding and the invested capital        |
| **Sell**             | Shares sold; the proceeds stay in the portfolio as cash              |
| **Dividend**         | A dividend received for a holding, also increasing the cash position |
| **Special Dividend** | A dividend marked as non-recurring/extraordinary                     |
| **Tax**              | A tax payment, e.g. a German "Vorabpauschale"                        |

There is no withdrawal type. See [There are no withdrawals](#there-are-no-withdrawals) for what that means for the numbers.

### Adding a transaction by hand

1. Select exactly one portfolio and open the **Transactions** tab.
2. Press **Add Transaction**.
3. Fill the form and press **Create**.

| Field                         | Required | Notes                                                                              |
|-------------------------------|----------|------------------------------------------------------------------------------------|
| **Transaction Type**          | yes      | Choosing `Dividend` reveals a **Special Dividend** checkbox                        |
| **Security**                  | yes      | Autocomplete; pick one of the offered securities, typing alone does not select one |
| **Date**                      | yes      | Date picker, formatted as configured under **Settings → Appearance**               |
| **Time**                      | no       | Only shown for `Buy` and `Sell`                                                    |
| **Quantity (original)**       | yes      | The number of shares as printed on the broker's document                           |
| **Quantity (split-adjusted)** | no       | The quantity in today's shares; leave empty when no split applies                  |
| **Gross Value**               | yes      | The amount before tax and fee, in the portfolio's currency                         |
| **Tax**                       | no       | Withholding or capital gains tax booked with this transaction                      |
| **Fee**                       | no       | Broker fee booked with this transaction                                            |

**Create** stays disabled until every required field is filled and every filled field is valid. A security that does not exist yet has to be
created first — see [Managing securities](#managing-securities).

### How the net value is computed

The dialog shows the resulting net value while you type:

- `Buy` and `Tax`: **net = gross + tax + fee**. Both add to what the transaction costs you.
- `Sell`, `Dividend` and `Special Dividend`: **net = gross − tax − fee**. Both reduce what arrives in the portfolio.

### Filling the form from a PDF

If an AI model is active (see [AI features](#ai-features)), the **Add Transaction** dialog carries an **Import PDF** button, and you can
also drop a PDF anywhere on the dialog. The model then reads one transaction out of that document and fills the form with it.

1. Press **Import PDF** and pick the broker's PDF, or drop the file on the dialog.
2. Wait for the progress bar. This takes seconds to minutes, depending on the model and your hardware.
3. Check every filled field against the document, correct what is wrong, and press **Create**.

Hints:

- Nothing is created until you press Create.
- The PDF needs a text layer.
- The security is matched by ISIN, so documents that don't provide exactly one ISIN are not compatible with this feature.

### Importing transactions from a CSV file

Press **Import Transactions** on the **Transactions** tab and pick **CSV**. The import is a four-step wizard. Nothing is written before
step 4.

**Step 1 — File.** Press **Select File** and pick the CSV exported from your broker. The wizard shows the file name, the number of parsed
rows, and an error if it could not detect a column separator. The first row is read as the header.

![Import step 1: the selected file and the number of parsed rows](./doc-assets/csv-import-step-1.png)

**Step 2 — Mapping.** Everything about interpreting the file is set here:

- **Separator** — `Semicolon (;)`, `Comma (,)`, `Tab` or `Pipe (|)`. Detected automatically, changeable here.
- **Column Mapping** — one dropdown per transaction field, listing the columns of your file. Required fields are marked with `*`:

  | Field            | Required | Note                                                |
    |------------------|----------|-----------------------------------------------------|
  | Date             | yes      |                                                     |
  | Time             | no       |                                                     |
  | Transaction Type | yes      | Its values are mapped below                         |
  | ISIN             | no       | At least one of ISIN, Name or Symbol must be mapped |
  | Name             | no       | At least one of ISIN, Name or Symbol must be mapped |
  | Symbol           | no       | At least one of ISIN, Name or Symbol must be mapped |
  | WKN              | no       |                                                     |
  | Quantity         | yes      |                                                     |
  | Gross Value      | yes      |                                                     |
  | Tax              | no       |                                                     |
  | Fee              | no       |                                                     |

- **Transaction Type Mapping** — once the type column is mapped, the wizard lists every distinct value found in it (`Kauf`, `BUY`,
  `Dividende`, …). Map each one to a TraQuity type, or to **Skip these rows** for the ones you do not want to import.
- **Date Format** — one of `yyyy-MM-dd`, `dd.MM.yyyy`, `dd/MM/yyyy`, `MM/dd/yyyy`, `d.M.yyyy`, `yyyy/MM/dd`.
- **Decimal Separator** — comma or dot, for the amount and quantity columns.

![Import step 2: column mapping, transaction type mapping, date format and decimal separator](./doc-assets/csv-import-step-2.png)

**Step 3 — Review.** A summary of what the import would do:

- **New Securities** — securities referenced by the file that the database does not know yet. They are created during the import, from the
  ISIN, name and symbol columns you mapped. Map as many of those three as your file has, so that matching against existing securities works
  and the created ones have usable details.
- **Transactions** — the count per transaction type, and the date range covered.
- **Skipped Rows** — rows that will not be imported, grouped by reason (an unmapped type value, an unparsable date, …).

![Import step 3: new securities, transaction counts per type and the date range](./doc-assets/csv-import-step-3.png)

Press **Start Import** to run it.

**Step 4 — Import.** A progress bar runs while the rows are sent. When it finishes, the step reports how many securities and how many
transactions were created out of how many attempted. If any row failed, a **Download Failed Rows** button appears, which saves exactly those
rows as a CSV — fix them there and import that file again. Press **Close** to return to the transaction list.

Any recorded stock split is applied automatically, so the imported quantities are already split-adjusted.

![The Transactions tab with the full transaction history](./doc-assets/portfolio-transactions.png)

### Importing transactions from a folder of PDF files

Press **Import Transactions** on the **Transactions** tab and pick **PDF**. This needs an active AI model (see [AI features](#ai-features));
the entry is disabled otherwise. The import is a five-step wizard. Nothing is written before the last step.

**Step 1 — Folder.** Press **Select Folder** and pick a folder of broker PDFs. The wizard shows the folder's path
and how many PDF files it found, including all PDFs from all subdirectories.

**Step 2 — Extract.** Press **Next** to start. The wizard reads the files one at a time, same as [Filling the form from a
PDF](#filling-the-form-from-a-pdf), and shows a progress bar and the file currently being read. A document that cannot be read, names no
ISIN, or states an incomplete transaction, does not stop the run — it is counted as faulty and listed in step 4. Nothing is written yet;
the collected transactions sit in the wizard only.

**Step 3 — Securities.** One row per ISIN the extraction found that the database does not know yet, with an optional **Name** field. An
empty name falls back to the ISIN. The step is optional: when every ISIN is already known it shows no rows and says that no security will be
created.

**Step 4 — Review.** A summary of what the import would do: the new securities from step 3, the transaction counts per type with the date
range, and the faulty files from step 2, each with its full path and why it produced nothing. Press **Start Import** to run it.

**Step 5 — Import.** A progress bar runs while the new securities and the collected transactions are created. When it finishes, the step
reports how many securities and how many transactions were created out of how many were collected. If a security could not be created, a
warning names it and how many of its transactions were skipped along with it — a transaction is never created for a security that does not
exist. Press **Close** to return to the transaction list.

Any recorded stock split is applied automatically, so the imported quantities are already split-adjusted.

Hints:

- This is an AI feature and as such has limited reliability.
- Depending on how many transactions you create, what AI model you picked and the capability of your machine it may take very long to do the
  import.
- If possible, use the CSV import instead of the bulk PDF import; it is faster and more reliable. You may consider using a third-party AI
  service to transform your PDFs into one CSV; but note that this is not a service offered by TraQuity and subject to the service provider's
  privacy statement, terms of service and other applicable conditions.

### Filtering, editing and deleting

The transaction table has a type filter (the icon toggles above the table) and a **Filter by Security** multi-select. Each row carries an
edit and a delete button; editing is done in place in the row.

## Managing securities

A security is a tradable instrument — a stock, an ETF, and so on. It has details such as its name and ISIN, an optional historical price
configuration, an optional dividend announcement configuration, and stock splits. Transactions reference securities, so a security has to
exist before a transaction can name it, and the CSV import creates the missing ones for you.

### Adding a security

On the **Securities** page, press **Add**. The wizard has four steps, and each step's **Next** stays disabled until that step is valid.

**Step 1 — Details**

| Field    | Required | Notes                                                                                |
|----------|----------|--------------------------------------------------------------------------------------|
| Logo     | no       | A PNG, selected with **Select Logo**; click the preview to replace it                |
| **Name** | yes      | Shown everywhere the security appears, and what a transaction's autocomplete matches |
| **ISIN** | yes      | Also drives the country flag shown in the securities list                            |
| Symbols  | no       | Ticker symbols; type one and press Enter to add it as a chip, several are allowed    |
| WKN      | no       | German securities identification number                                              |
| Sector   | no       | Free text; this is what *Group by sector* on the Holdings tab groups by              |
| Type     | yes      | `Stock`, `ETF`, …                                                                    |

**Step 2 — Historical Prices.** Which data source delivers this security's prices, and how it is identified there:

- **Enabled / Disabled** — whether prices are fetched at all. A configuration can be prepared and left disabled.
- **Data Source** — one of the sources under **Settings → Historical Security Prices**.
- **External Security ID** — the identifier the data source expects, e.g. `MSFT` for Twelve Data or `MSFT.US` for EODHD. This is what the
  `#id()` template function in the source's URL is replaced with.
  For a source whose URL uses `#id(isin)`, the field shows the security's ISIN and is locked.

The step is skippable: a security without a price configuration only has the prices of its buy and sell transactions.

**Step 3 — Dividend Announcements.** The same three settings for upcoming dividend announcements: **Data Source**, **External Security ID**
and an **Active** checkbox. Also optional.

**Step 4 — Summary.** A recap of the three steps. Press **Complete** to create the security.

![The add-security wizard: details, historical prices, dividend announcements, summary](./doc-assets/add-security-wizard.png)

If a step reports *No Data Sources available*, no data source of that kind exists yet — see [Market data sources](#market-data-sources).

### Editing a security

HOver a security in the list and click the pen on the right to open **Edit Security**. It carries the same three sections as tabs, plus
**Stock Splits**. A dot on a tab label marks unsaved changes there, a warning triangle marks invalid ones.

- **OK** saves and closes.
- **Apply** saves and keeps the dialog open.
- **Cancel** discards everything unsaved.

This is also where a prepared-but-disabled price configuration is switched on, for example for the Microsoft and Apple examples in a fresh
database, once your API key is set.

For a security that already has a price configuration, the **Historical Prices** tab shows **Delete Stored Prices on Save**. It decides what
happens to the prices fetched from data sources when you save a change on that tab, and it is off whenever the dialog opens.

- **Off** — the stored prices stay. New prices are fetched the next time TraQuity starts.
- **On** — the stored prices fetched from data sources are deleted. An enabled configuration fetches its prices again right away.

The prices of your buy and sell transactions stay either way, except on days a data source has delivered a price for. The next start prices
those days by their trades again, unless a data source delivers a price for them. If fetching fails, e.g. without an internet connection,
the changed configuration is saved anyway.

### Stock splits

Open **Edit Security → Stock Splits**. The tab lists the recorded splits with ex-date, ratio and resulting multiplier, and a row to add one:

1. Pick the **Date** (the ex-date).
2. Enter **Quantity old** and **Quantity new** — a 4-for-1 split is `1` old, `4` new. The resulting multiplier is shown next to the fields.
3. Leave **Update transactions and historical prices** ticked to have existing transactions and stored prices before that date adjusted by
   the multiplier. Untick it if your broker's data is already split-adjusted.
4. Press the save button.

Note that once a stock split for a date is saved, no more stock splits can be saved for that day or any days before. So if you have
multiple stock splits to configure for one stock, do so in chronological order.

### Security groups

Under **Settings → Security Groups**, several securities can be grouped under one name — the ADR and the ordinary share of one company, or
the share classes of a dual-class listing. Press **Add new Security Group**, enter a **Name**, add securities under **Members**, and press
**Save**. Grouped securities are displayed under the group's name. The logo is chosen from one of the securities contained therin, so for
best experience ensure all securities belonging to the same group have the same logo configured.

![Settings — Security Groups: a group with its members](./doc-assets/settings-security-groups.png)

### The securities list

![The Securities page with the securities list](./doc-assets/securities-list.png)

![A security's historical price chart, opened from the list](./doc-assets/security-price-chart.png)

The list carries a search field and shows, per security, its logo, ISIN with country flag, name, symbols, sector and the last known price.
The last known price is shown in a slider, where the left end represents the 52-week low and the right end the 52-week high. This helps you
to quickly get an idea where the price is at, without having to open the chart.

Prices are shown in the currency of the selected portfolios, or in EUR while no portfolio is selected. A price that cannot be converted into
that currency is left out (see [Currency conversion](#currency-conversion)). An icon replaces the slider when the last known price is older
than six days or no price of the last 52 weeks is left. Hovering it shows the date of the last known price. A security without any price
shows no icon and no slider.

A security whose price configuration is disabled under **Edit Security → Historical Prices** shows a resume button instead of the slider or
the icon. Pressing it enables the configuration again. Its data source, its external security ID and the stored prices stay as they are.

Clicking a row opens the security's historical price chart. The chart starts in the currency of the selected portfolios, or in EUR while no
portfolio is selected. Pick another **Currency** below the chart to see the prices in it. The chart always shows a currency. A weekday
without a price of its own shows the latest price before it, up to today.

## Market data sources

A **data source** describes one HTTP/JSON API: which URL to call, which JSON paths to read, how to interpret dates and currencies. A
**configuration** on a security then binds that source to one security via an external ID. There are two kinds of source, and they are
managed separately:

- **Settings → Historical Security Prices** — daily prices per security.
- **Settings → Dividend Announcements** — upcoming dividends per security.

TraQuity ships with preconfigured price sources and dividend announcement sources, requiring a personal API key. TraQuity is not affiliated
with any provider, and your use of their APIs is subject to their terms and plan limits. The same applies to any source you add yourself.

### Entering an API key for a preconfigured source

1. Open **Settings → Historical Security Prices** or **Settings → Dividend Announcements**.
2. Select the datasource in the list on the left.
3. Enter your key in the **API Key** field and press **Save**.

A preconfigured source shows only the API key form, because everything else about it is already set. The preconfigured sources may also not
be deleted. Deleting them by hand from the database is strongly discouraged, as future updates of the TraQuity app may reference their
database IDs and therefore, your database may be incompatible with future updates of the app.

### Adding, replacing and deleting a data source

Every other data source is defined by a JSON file:

1. Open **Settings → Historical Security Prices** or **Settings → Dividend Announcements**.
2. Press **Add new Data Source** in the list on the left, or select an existing source to replace its definition.
3. Press **Select Configuration File** and pick your JSON file.
4. Press **Save**.

**Save** stays disabled until a valid file has been selected. A file is rejected when it is not valid JSON, when a required field is
missing, when a value has the wrong type, or when it carries a key that does not belong to this kind of data source. The two exceptions are
`id` and `version`: a file exported from an existing source may carry them, and they are ignored.

To delete a source, press the bin button on its card and confirm. A security still pointing at a deleted source loses its price or
announcement updates.

### The file format

Both kinds share most of their fields. Every field below is required unless marked optional.

| Field                | Type              | Meaning                                                                                   |
|----------------------|-------------------|-------------------------------------------------------------------------------------------|
| `name`               | string, 1–255     | The name shown in the settings list                                                       |
| `urlPatterns`        | array, ≥ 1 entry  | **Prices only.** One entry per time span, see below                                       |
| `urlPattern`         | string            | **Announcements only.** The single URL to call                                            |
| `requestHeaders`     | array             | `{"headerName": "...", "headerValue": "..."}` pairs; may be empty                         |
| `jsonPathDate`       | string            | JSON path to the dates in the response                                                    |
| `jsonPathValue`      | string            | JSON path to the prices, or to the dividend amounts per share                             |
| `dateFormat`         | object            | `{"format": "..."}`, see below                                                            |
| `jsonPathCurrency`   | string, optional  | JSON path to the currency; when absent, the external security ID is used as the raw value |
| `regexCurrency`      | string, optional  | Regular expression applied to that raw currency value                                     |
| `regexCurrencyGroup` | integer ≥ 0, opt. | Which capture group of `regexCurrency` to take; defaults to the whole match               |
| `currencyMappings`   | array             | Rewrites of the extracted currency, see below; may be empty                               |
| `marketCloseTimes`   | array, optional   | **Prices only.** When today's price may be stored, see below                              |

`dateFormat` takes one of three shapes:

```json
{
  "format": "TIMESTAMP_SECONDS"
}
{
  "format": "TIMESTAMP_MILLISECONDS"
}
{
  "format": "CUSTOM_STRING",
  "customPattern": "yyyy-MM-dd"
}
```

`customPattern` is a Java `DateTimeFormatter` pattern and is what `CUSTOM_STRING` needs; the two timestamp formats take the number as it
comes.

A `currencyMappings` entry rewrites what the response reports:

```json
{
  "currencyKey": "GBp",
  "mappedCurrencyCode": "GBP",
  "multiplier": 0.01
}
```

`mappedCurrencyCode` is a three-letter uppercase code. `multiplier` is optional and multiplies the value — the example turns pence into
pounds. This is also how an exchange suffix becomes a currency: EODHD reports no currency at all, so its source extracts `US` from the
external ID `MSFT.US` with `regexCurrency` and maps `US` to `USD`.

A `marketCloseTimes` entry is a closing time in one time zone:

```json
{
  "time": "16:00:00",
  "timeZone": "America/New_York"
}
```

The app will only persist a price for today's date if all `marketCloseTimes` of the data source have passed. It is highly recommended to put
above example into every historical security price data source. Along with the market close time of other exchanges that are important to
you.

### Creating a historical security price data source

`urlPatterns` is the one part with real logic behind it. Each entry pairs a URL with the number of days that URL covers:

```json
{
  "timespanInDays": 30,
  "urlPattern": "https://example.com/prices/#id()?days=30&key=#mask(YOUR_KEY)"
}
```

TraQuity picks among them by how much history it is missing for that security:

- **No prices stored from this data source yet:** every URL is called, from the shortest time span to the longest, and the results are
  merged. The longest one is what backfills the history.
- **Prices already stored from this data source:** the URLs are called in ascending order of `timespanInDays` until one covers the gap since
  the newest price stored from this data source, then it stops. A daily start therefore only ever calls the smallest URL — which is what
  keeps a free plan's request budget intact.

A `BUY` or `SELL` prices its security on its date (gross value / split-adjusted quantity, in the portfolio's currency). A buy with a gross
value of zero does not count, a sell at zero does. The last trade of the day decides. Changing or deleting trades updates the price;
deleting a portfolio leaves it. A data source overwrites such prices, and a trade never changes a price from a data source. On every start,
after fetching from the data sources, each day with a trade but without a price is priced by its trades.

So provide several spans (a week, a month, a year, everything) when the API supports it, and a single large one otherwise. There is no
special timespan for 'maximum' or 'everything', so rather pick a very high number for that. Take note, that you are not able to fetch market
data older than the longest timespan defined by the data source.

A complete example:

```json
{
  "name": "Example Prices",
  "urlPatterns": [
    {
      "timespanInDays": 30,
      "urlPattern": "https://example.com/prices/v1/#id()?range=30d&key=#mask(YOUR_KEY)"
    },
    {
      "timespanInDays": 365,
      "urlPattern": "https://example.com/prices/v1/#id()?range=1y&key=#mask(YOUR_KEY)"
    }
  ],
  "requestHeaders": [
    {
      "headerName": "Accept",
      "headerValue": "application/json"
    }
  ],
  "jsonPathDate": "$.prices[*].date",
  "jsonPathValue": "$.prices[*].price",
  "jsonPathCurrency": "$.currency",
  "dateFormat": {
    "format": "CUSTOM_STRING",
    "customPattern": "yyyy-MM-dd"
  },
  "currencyMappings": [
    {
      "currencyKey": "GBp",
      "mappedCurrencyCode": "GBP",
      "multiplier": 0.01
    }
  ],
  "marketCloseTimes": [
    {
      "time": "16:00:00",
      "timeZone": "America/New_York"
    },
    {
      "time": "22:00:00",
      "timeZone": "Europe/Berlin"
    }
  ]
}
```

How the response is read:

- `jsonPathDate` and `jsonPathValue` must select **lists of equal length** — one date per price. A response where the two differ in length
  is discarded entirely, with the reason in `traquity.log`.
- `jsonPathCurrency` may select either a list of the same length or a single value, which then applies to every row.
- Rows whose date, value or currency is `null` are skipped.
- Only dates **before today** are stored, unless `marketCloseTimes` is given: then today's price is stored once every listed closing time
  has passed. Dates in the future are never stored.
- A price that is not newer than the newest stored one is ignored, so re-fetching never overwrites history.

### Creating a dividend announcement data source

The announcement file is the same minus `urlPatterns` and `marketCloseTimes`, plus a single `urlPattern`:

```json
{
  "name": "Example Dividends",
  "urlPattern": "https://example.com/dividends/#id()?from=#date(yyyy-MM-dd,0)&token=#mask(YOUR_KEY)",
  "requestHeaders": [
    {
      "headerName": "Accept",
      "headerValue": "application/json"
    }
  ],
  "jsonPathDate": "$.dividends[*].payDate",
  "jsonPathValue": "$.dividends[*].amount",
  "jsonPathCurrency": "$.dividends[*].currency",
  "dateFormat": {
    "format": "CUSTOM_STRING",
    "customPattern": "yyyy-MM-dd"
  },
  "currencyMappings": []
}
```

Here `jsonPathDate` selects the **pay date** and `jsonPathValue` the **amount per share**. The same equal-length rule applies. Announcements
whose pay date lies before today are discarded, and one already stored for the same security, date and amount is not stored twice.

### Template functions

URL patterns and header values are templates. A function is written `#name(arguments)` and is replaced before the request is sent.

| Function                  | Replaced with                                                       |
|---------------------------|---------------------------------------------------------------------|
| `#id()`                   | The security's **External Security ID** for this data source        |
| `#id(isin)`               | The security's **ISIN**                                             |
| `#date()`                 | Today as `yyyy-MM-dd`                                               |
| `#date(pattern)`          | Today, formatted with a Java date pattern, e.g. `#date(dd.MM.yyyy)` |
| `#date(pattern,daysBack)` | The same, moved back by that many days, e.g. `#date(yyyy-MM-dd,30)` |
| `#mask(secret)`           | The argument itself — and the value is masked in the log output     |
| `#uuid()`                 | A fresh random UUID                                                 |
| `#rng(min,max)`           | A random integer between `min` and `max`, both inclusive            |
| `#base64(text)`           | The argument, base64-encoded                                        |

Put an API key into `#mask(...)` instead of writing it plainly: it is what keeps the key out of `traquity.log`, and for a preconfigured
source it is also the place the **API Key** field writes to.

`#id` has two variants, and a data source commits to exactly one: every URL must contain at least one `#id()` or `#id(isin)`, and every
`#id` template in the source — in a URL or in a header value — must use the same. A data source saved with both variants, or with anything
else, is refused. A data source keyed by `#id(isin)` needs no **External Security ID** at all: TraQuity substitutes the security's own ISIN
instead.

## AI features

TraQuity can run a language model on your own computer. It is switched off until you turn it on, and it currently serves exactly one
feature: [filling the transaction form from a PDF](#filling-the-form-from-a-pdf). A model is downloaded once; running it afterwards makes
no network request at all. Everything below lives under **Settings → AI**.

### Turning it on

The section starts with a notice: the model weights come from third parties, the download is large in size, answers can be wrong, and none
of this is financial advice. Press **Confirm** to get past it. Confirming downloads nothing — it only opens the section.

### Choosing a model

The section lists the models TraQuity offers, each with its size, its license and a status:

| Status          | Meaning                                            |
|-----------------|----------------------------------------------------|
| **Active**      | This is the model the app uses                     |
| **On disk**     | Downloaded, but another model is active or none is |
| **Not on disk** | Not downloaded                                     |

Next to it, TraQuity states what it makes of that model on this machine. It probes the GPU once per start:

| Label                       | Meaning                                                                     |
|-----------------------------|-----------------------------------------------------------------------------|
| no label                    | Your GPU has enough free memory for this model                              |
| **Needs X, Y available**    | The GPU was found, but has less free memory than recommended for this model |
| **No supported GPU**        | No GPU TraQuity can use was found                                           |
| **GPU backend unsupported** | A GPU was found, but not one that is recommended                            |
| **Not probed**              | The probe itself failed; a warning at the top of the section says so too    |

A label is a recommendation, not a lock: any listed model can be downloaded and activated. A model that fits into the GPU answers in
seconds; one that does not runs partly or fully on the CPU, which works but can take minutes to produce a result. In this case, it may
feel like the application hangs.

![Settings — AI: the offered models with their size, status and this machine's verdict](./doc-assets/settings-ai.png)

### Downloading, activating and removing

**Download** asks for a folder to put the model file in and then runs in the background — the progress, speed and remaining time appear in
the app header, so you can keep using the app while it downloads. TraQuity checks that the folder's disk has space before it starts. Only
one download runs at a time: while one runs, every **Download** button is disabled.

**Activate** makes a downloaded model the one the app uses. At most one model is active at any given time, so activating one deactivates any
other.

**Remove** asks for confirmation and then deletes the model file from disk.

### Adjusting the PDF import prompt

The instructions the model gets for the PDF import are a file that ships with the app, and you can override them when the results on your
own broker's documents are poor. The packaged file is `prompts/transaction-extraction/default.md` in the app's `resources` directory
(`TraQuity.app/Contents/Resources/` on macOS); copy it to `ai/prompts/transaction-extraction/default.md` inside the `traquity` folder in
your home directory and edit that copy. TraQuity prefers your copy over the packaged one on every import, so nothing has to be rebuilt and
deleting the copy restores the shipped instructions. `traquity.log` records which file was used for each import, which is the quickest way
to tell whether your copy is in effect.

Hint: At the cost of providing your documents to an online LLM, you can have a stronger LLM figure out a good prompt for your broker's PDF
files.

## A tour of the screens

### Dividends

Upcoming dividend announcements, grouped by week. New announcements also appear under the notification bell in the header.

![Upcoming dividend announcements grouped by week](./doc-assets/dividends-upcoming.png)

### Settings

- **Appearance** — date, currency and number formats. **Hide Absolute Values** masks currency amounts app-wide, which is useful when
  sharing a screen. **Christmas Theme**, on by default, hangs a garland with fairy lights under the header, lets snow fall over the app
  and settle on the cards, and puts a decorated tree with presents, a snowman and a candle under the side menu. It's purely decorative
  and offered from the first Sunday of Advent through January 6th, or at any time while dev mode is on. **Enable Dev Mode** unlocks direct database access, see
  [Dev mode and direct database access](#dev-mode-and-direct-database-access).
- **Historical Security Prices** / **Dividend Announcements** — manage your data sources and their API keys.
- **Security Groups** — organize securities into named groups.
- **Third-Party Apps** — register third-party apps and see their permissions. See
  [Registering a third-party app](#registering-a-third-party-app).
- **Database** — **Restart & configure database…** restarts the app into the configuration screen, where the database file and the Java
  runtime can be changed.
- **AI** — download, activate and remove the local model used by the PDF import. See[AI features](#ai-features).

![Settings — Appearance: formats, Hide Absolute Values, Dev Mode](./doc-assets/settings-appearance.png)

![Settings — Database with the restart action](./doc-assets/settings-database-java-config.png)

### The header

Besides the page controls, the header holds the notification bell for new dividend announcements, the
[update button](#updating-traquity) that appears when a newer TraQuity release exists on GitHub, a link to the GitHub repository, an
**About** dialog with version and third-party license information on its `About` tab and the
[transparency note](#privacy-what-leaves-your-computer) on its `Transparency` tab, and — while dev mode is active — the database button. A
running [AI model download](#ai-features) or [update download](#updating-traquity) shows its progress here too, and an unpacked update
shows `Restart Now to update`.

## Currency conversion

TraQuity converts an amount from one currency into another with the ECB exchange rates it has stored. A day has a rate for converting
from `A` into `B` if it has one of these, taken in this order:

1. The exchange rate from `A` into `B`.
2. The inverse exchange rate: the rate from `B` into `A`, inverted.
3. The rate through EUR: the rate from EUR into `B`, divided by the rate from EUR into `A`, both of that day.

Which day's rate applies depends on the amount.

An amount that belongs to a day, e.g. a historical price:

1. The rate of that day.
2. If that day has none, the rate of the latest earlier day that has one.
3. If no earlier day has one, the amount cannot be converted.

An amount that belongs to no day, or to a day in the future, e.g. a dividend announcement:

1. The rate of the latest day that has one.
2. If no day has one, the amount cannot be converted.

## Understanding your performance numbers

TraQuity shows several numbers that all describe "performance" from different angles. This section explains what each one means, so the
figures do not look contradictory.

### There are no withdrawals

TraQuity does not model money leaving your portfolio. When you sell a holding or receive a dividend, the proceeds become **cash held inside
the portfolio**, available to fund your next buy, or sitting there earning nothing until you reinvest it. If a tax payment (for example a
German "Vorabpauschale") exceeds the available cash, the shortfall is treated as freshly invested capital, exactly like a deposit.

Money coming in is booked before money going out, but only within a single day. The day always comes first, so money from a later day
never pays for something on an earlier day. On a single day, the cash from a dividend, a tax refund or a sale is available to fund the
buys and tax payments of that day, no matter in which order you entered them. Within a day, the order is:

1. Dividends.
2. Taxes, the lowest amount first, so that refunds come before payments.
3. Sells without a time.
4. Buys without a time.
5. Buys and sells with a time, from the earliest to the latest.

Within each step, transactions that tie are booked in the order you entered them.

One consequence is worth knowing: **"Invested Capital" only ever grows.** It represents everything you have ever put into the portfolio, in
stock or in cash. It does not shrink when you sell something, because selling does not take money out of the portfolio.

### Growth (abs. / rel.)

The KPI tiles and the chart tooltip on the Performance tab show the portfolio's raw value change over the selected period: how much the
total portfolio — stocks **and** cash — moved, in currency and in percent. It is not corrected for money deposited during that period, so
fresh capital shows up as growth too. The **Add Cash to Absolute Value** checkbox switches between including and excluding idle cash. **Show
Invested Capital** compares the portfolio's total value against the total amount ever put in.

### XIRR

XIRR (Extended Internal Rate of Return) is the portfolio's **annualized money-weighted return**. It treats every deposit as money leaving
your pocket and the current total portfolio value (stocks + cash) as what you would get back if you liquidated everything today, then solves
for the constant yearly rate that makes those numbers consistent. Larger and longer-held contributions weigh more heavily than small, recent
ones.

### Fixed Interest Benchmark

This compares the portfolio against a fixed-interest alternative. There are two variants:

- **Cash-flow-based** — "what if I had put the same money into a fixed-interest account instead?"
- **Regular Investments** — a monthly savings plan, either with a fixed monthly contribution or reinvesting whatever you actually invested
  into the portfolio that month. You can configure the day of deposit; a day falling on a weekend is carried out on the next Monday.

One thing to watch: the interest rate you enter is a **nominal rate**, compounded at whichever interval you choose (quarterly by default).
XIRR is an effective annual rate. A nominal 16.5% compounded quarterly works out to roughly 17.5% effective annual, so the benchmark rate
that visually matches your portfolio curve can differ from your XIRR by about a percentage point. Neither number is wrong; they are
different conventions.

### Security Benchmark (Cash-flow-based)

This answers: "what would the money I put into the portfolio be worth if I had invested all of it into one security instead?" Pick the
**Security** from the list, and press **Start benchmark**.

The **Initial Investment** buys shares on the oldest shown day. It starts out as the portfolio value of that day and follows the date range
you select. Leave it empty to start the line at `0`. Every later increase of the invested capital buys shares on the day it happens. Shares
may be fractional. The line shows what the shares are worth at each shown day's price. A day without a price of its own is valued at the
latest price before it.

A price of `0` followed by a higher price later on counts as a wrong price: that day is valued and buys at the latest price above `0` before
it. Without one, its money waits as cash until the first price above `0`. A price of `0` that lasts until the newest shown day counts as a
total loss: from then on the shares are worth `0`, and money put in afterwards stays cash, since nobody would buy a worthless security.

The line is shown in the currency of the selected portfolios, converted as [Currency conversion](#currency-conversion) describes. It follows
the price only: dividends of the security are not part of it. Only a security whose prices reach back to the oldest shown day can be
picked. A price counts only where it can be converted into the currency of the selected portfolios. Any other security is listed greyed out,
with the day its prices start beside it, or **No prices** if it has none.

![A running Security (Cash-flow-based) benchmark (orange) with its summary, next to the portfolio value curve](./doc-assets/portfolio-performance-benchmark.png)

### Security Benchmark (Regular Investments)

This answers: "what would a monthly savings plan in one security be worth?" Pick the **Security** from the list, and press **Start
benchmark**.

The savings plan invests on the same days and the same amounts as the Regular Investments variant of the [Fixed Interest
Benchmark](#fixed-interest-benchmark). Set the **Deposit Day (1 - 28)**, then either keep **Automatically reinvest real cash flows** on to
invest what the invested capital grew by in each month, or switch it off and enter a fixed **Investment Amount**. An increase of the
invested capital buys nothing on its own day: the savings plan decides what goes in and when.

The **Initial Investment** goes in on the oldest shown day, on top of any installment due that day. It starts out as the portfolio value of
that day, follows the date range you select, and may be left empty.

Each installment buys shares at the price of the day it is deposited. The line shows what the shares are worth at each shown day's price.

Prices, prices of `0`, currency and the securities you can pick work as for the [Security Benchmark
(Cash-flow-based)](#security-benchmark-cash-flow-based).

### Security Benchmark (Lucky Investor)

This answers: "what is the best and the worst my money could have done in one security?" Pick the **Security** from the list, and press
**Start benchmark**. The chart draws two lines, named after the security with **(lucky)** and **(unlucky)** added.

The money is grouped by calendar year. A year's money is what the invested capital grew by during that year. The oldest shown year also
gets the **Initial Investment**. It starts out as the portfolio value of the oldest shown day, follows the date range you select, and may be
left empty.

Each line invests a year's money in one go:

- The lucky line buys on the year's shown day with the lowest price. If several days share that price, it buys on the latest of them.
- The unlucky line buys on the year's shown day with the highest price. If several days share that price, it buys on the earliest of them.

A line reads `0` until it has bought for the first time. Prices of `0` count as for the [Security Benchmark
(Cash-flow-based)](#security-benchmark-cash-flow-based): a wrong price of `0` takes the latest price above `0` before it, so a line can buy
on that day. Neither line buys on any other day priced `0`. A year whose invested capital did not grow, or that has no price above `0`, buys
nothing. If that year comes after a total loss, both lines keep its money as cash from the year's first shown day on.

Both lines know the whole year in advance: money gained in December can buy at the January low. This is what makes the lucky line a best
case. The calendar year limits how far ahead it can look. Only the shown days count, so another date range can move both purchases.
Between the two purchases of a year, the unlucky line can be above the lucky one. By the end of the year, the lucky line is back on top.

Prices, currency and the securities you can pick work as for the [Security Benchmark
(Cash-flow-based)](#security-benchmark-cash-flow-based).

### Benchmark summary

While a benchmark line is drawn, the header of the benchmark panel, next to **Stop benchmark**, shows how the line ended on the last shown
day:

| Figure              | Shows                                                                                                |
|---------------------|------------------------------------------------------------------------------------------------------|
| name                | the line's name as the chart tooltip shows it, marked in the line's color                            |
| **Valued on**       | the last shown day                                                                                   |
| **Difference abs.** | how far the portfolio value of that day is above or below the line                                   |
| **Difference rel.** | the same, relative to the line's value of that day                                                   |
| **Growth abs.**     | what the portfolio's **Growth abs.** tile would show, were the portfolio worth the line's last value |
| **Growth rel.**     | what the portfolio's **Growth rel.** tile would show, were the portfolio worth the line's last value |

Growth is measured the way the [KPI tiles](#growth-abs--rel) measure it, so the portfolio's **Growth abs.** minus the benchmark's equals
**Difference abs.**. A date range showing a single day has no growth: both growth figures show `0`. Figures are signed and colored like the
KPI tiles, so the portfolio being ahead shows positive. **Difference rel.** shows `∞` for a line ending at `0` and `–` for one ending below
`0`.

The [Security Benchmark (Lucky Investor)](#security-benchmark-lucky-investor) shows one outcome per line. Every other benchmark shows one.

With **Hide Absolute Values** on, the outcome masks **Difference abs.** and **Growth abs.**, and the benchmark masks the amounts in
**Initial Investment** and **Investment Amount**. Benchmarks stay fully usable: every one can be configured, started and stopped as before.

### Holding-level returns

The Holdings view is the exception: the return shown per holding is deliberately **cash-exclusive**. It is the gain or loss on that specific
holding relative to what you paid for it, the same figure any broker or stock screener shows. Cash sitting elsewhere in the portfolio has no
bearing on how one particular stock performed.

For every current holding, the view also shows net income, which is dividends and special dividends minus taxes.

Clicking a holding opens its details dialog on the **Lots** tab. **Lots** on the left lists every lot you currently hold, each with its buy
date and time, holding period, purchase value, cost basis (purchase value plus the fees and taxes of that purchase, shown when there were
any), market value, CAGR and return. **Sell Simulation** on the right estimates what selling part of the holding would yield.

![Holding details: the lots on the left, the sell simulation on the right](doc-assets/portfolio-holding-details-lots.png)

The **Performance Breakdown** tab sums up the holding's whole transaction history, including shares already sold: Buys, Sells,
Dividends, Taxes and Fees add up to Net cash flow, which together with Market value sums to the Total return and its percentage. Cost
basis carries an info tooltip breaking it into buys, taxes and fees. With **Hide Absolute Values** on, every figure is hidden except the
relative total, the rates of return and their period.

**XIRR** is the annualized money-weighted return of the same history. Every buy counts as money you put in, every sell and dividend as money
paid out to you, each at its net value. What you still hold counts as paid out at its market value today. Once everything is sold, the XIRR
ends with the last transaction. A dividend raises the XIRR, while a tax or a fee lowers it. Where no rate can be determined, for example
when everything was bought and sold on the same day, it shows `–`.

**TTWROR** (True Time-Weighted Rate of Return) leaves out how much money was invested. It chains the returns of the stretches between your
transactions, so it tells how well the securities did, dividends, taxes and fees included. Use it to compare against a benchmark or another
selection. Money you put in counts at the start of its day and meets what you already held at its value of the day before. Money paid out
to you counts at the end of its day, a tax refund included. A tax or dividend booked after everything was sold counts for the holding before
it. Its yearly rate covers the same period as the XIRR, days on which nothing was held counting at a return of 0. Where a holding grew out
of nothing, for example free shares while nothing else of the selection was held, both show `–`.

**Period** shows the dates XIRR and TTWROR are measured over.

The XIRR is higher than the yearly TTWROR when more money was invested while the securities did well, and lower when more was invested while
they did poorly. Both rates start with your first transaction and, once everything is sold, end with your last, so the gap between them says
nothing about how well those two were timed.

A security you still hold that has no price counts as worth nothing in Market value, and so in Total return, XIRR and TTWROR.

![Performance breakdown of a holding](doc-assets/portfolio-holding-details-performance-breakdown.png)

The same breakdown exists for more than a single holding: clicking a group's label in the list or its arc in the allocation chart opens it
for that group, and clicking the total above the list or the center of the allocation chart opens it for the whole portfolio selection. The
whole portfolio selection's breakdown shows no rates of return: they would leave out cash, and the **Performance** tab shows the portfolio's
XIRR with cash included. Also see [Why these numbers differ from each other](#why-these-numbers-differ-from-each-other).

![Performance breakdown of the Technology sector](doc-assets/portfolio-sector-performance-breakdown.png)

#### Sell Simulation

Enter **Shares to Sell** — the hint below the field states how many you hold, and more than that is refused — and a **Price per Share**,
which starts out pre-filled with the holding's current price per share. **Tax-free Gains %** is the portion of the gain that stays untaxed,
**Tax Rate %** the rate applied to the rest, and **Fee** the cost of the sale itself. Two toggles decide what the taxable gain is measured
against: **Fees Reduce the Taxable Gain** subtracts the buy fees of the lots being sold and the selling fee, **Buy Taxes Reduce the Taxable
Gain** subtracts the taxes paid on those purchases. Switched off, a fee or tax still lowers the net value, just not the taxable gain.

Lots are consumed oldest first (FIFO). The lots on the left shade over to show how far the sale eats into each one, so you can see which
purchases a given quantity would sell. The four figures update while you type: **Gross Value** (shares × price), **Taxable Gain**, **Taxes**
and **Net Value**, which is the gross value minus the full fee and the taxes.

The simulation needs a holding of a single security, and it needs absolute values to be visible — with **Hide Absolute Values** on, or
for a holding that merges several securities, it shows a notice instead of the form.

The result is arithmetic over the numbers and transactions you provide, nothing more. It is not tax or investment advice, and what you
actually receive and owe depends on your broker's settlement and your own tax situation, which the app knows nothing about. **Your actions
remain your own responsibility.**

### Why these numbers differ from each other

A holding's line in the **Holdings** list, its **Performance Breakdown** and the **Performance** tab look at the same portfolio from three
different angles. Their figures mostly differ, which is not a malfunction of the app but an expected behavior:

- **A line in the list, and the group and portfolio totals above it** answer "what are the shares I hold right now worth, compared to what I
  paid for them?". They cover the shares still held and their purchase value. They ignore shares already sold and reinvesting cash.
- **A Performance Breakdown** — of a holding, of a group, or of the whole portfolio selection — answers "what did this cost me, and what
  came back out of it?". It covers every buy, sell, dividend, tax and fee ever booked for those securities, plus the market value of what
  is still held. It ignores reinvested cash. Its total return also ignores how long your money was invested, while its XIRR, shown for a
  holding or a group, takes that into account.
- **The Performance tab** answers "how did the portfolio's total value develop over the period I selected?". It covers stocks and cash
  together, counts money deposited during the period as growth, and expresses return as an annual rate via XIRR. Most importantly, it
  is aware of reinvesting cash: When you sell shares or receive dividends or tax refunds, that money goes into your cash position. The next
  expenses you have, such as a tax payments or buying new shares, first uses up that cash before 'new cash' flows into your portfolio.

What follows from that:

- A security you sold completely is gone from the list and from the total above it, while its buys, sells and dividends keep counting in
  the breakdown of its group and of the portfolio.
- A holding you once sold at a loss and bought again can show a gain in the list and a loss in its breakdown. The list only knows the shares
  you hold today; the breakdown also knows the gains and losses you realized before, as well as all taxes and fees.
- Dividends (less taxes) are reported as net income of their own in the list and are folded into the total return in the breakdown. A
  holding whose price went nowhere is therefore flat in the list and up in its breakdown.
- The portfolio total above the list and the portfolio's breakdown differ by exactly the realized part of your history: the proceeds of sold
  shares against what those shares cost, the dividends, and every tax and fee. Neither of the two contains cash.
- Growth on the Performance tab measures value, not return, so money you deposited during the period counts as growth there. The
  breakdown's **Total return** measures against what you put in, so a deposit alone does not move it.
- The breakdown's percentage divides by everything ever paid in for that selection — buys plus the taxes and fees of every transaction,
  taxes on sales and dividends included. The list's percentage divides by the purchase value of the shares you still hold.
- Total return in the breakdown is not comparable to any XIRR either: 40% total over eight years is not 40% a year. XIRR annualizes and
  weighs every contribution by how long it was invested.
- The breakdown's XIRR and the Performance tab's XIRR differ as well. The breakdown pays every sale and dividend out to you and counts every
  buy as fresh money. The Performance tab keeps that money as cash in the portfolio and spends it on the next buy. Sell one holding and buy
  another of the same group from the proceeds: the group's breakdown counts both in full, the Performance tab only the part of the buy the
  cash did not cover.
- The breakdown's XIRR and TTWROR differ too. XIRR weighs every stretch of time by how much of your money was in it, TTWROR weighs them all
  the same. XIRR above TTWROR means more of your money was in while the securities did well.

## Dev mode and direct database access

Enable **Dev Mode** under **Settings → Appearance** and a database button appears in the header. It opens a dialog with the embedded H2 web
console and the connection details — JDBC URL, user, password, file location. Copy or type these into the web console to gain access. The
console runs only while dev mode is on. Turning dev mode off closes it, along with every open session.

This is raw SQL access to your live data. Make a backup before changing anything, and treat the connection details as sensitive: they
include the database password in plain text.

Accessing your raw data through the app is one of the ways this app grants you full sovereignty about YOUR data. Keep in mind that changes
you apply here may break the database. Some errors may be visible immediately, some might be visible later or with the next app update.

## Troubleshooting

**The unlock screen says *wrong password or corrupted database***
The backend could not open the file with the password you typed. Try again, and check `traquity.log` for the underlying error.

**`OK` on the unlock screen stays disabled**
The app remembers a password for this database and your input does not match it. If the file's password was changed outside the app. Choose
**Use a different database…**, then press **Re-verify the password on next start** in the configuration screen.

**The app opens the configuration screen with a warning notice**
A start failed for a database whose password was remembered, Java could not be resolved, or the backend handed over an invalid certificate
or token. The notice names the file; `traquity.log` names the cause.

**The app opens the configuration screen on every start**
`traquity.config.json` cannot be read, or it names no database. Repair or delete the file, or select a database and press **Save & start**.

**The screen says *TLS verification is disabled**
`NODE_TLS_REJECT_UNAUTHORIZED` is set to something other than `1`. Unset it, or set it to `1`, and start the app again.

**The app starts into an empty database**
The configured path points at a file that does not exist, so a new, empty database was created there. Quit, delete that new file, and select
the real database file with **Use existing…** in the configuration screen. See [Moving the database](#moving-the-database).

**The splash screen never goes away**
The backend did not become reachable. Check `traquity.log`, and check that nothing else occupies port `23726` or, with dev mode on, port
`29232`.

**A data source file cannot be saved**
The file is not valid JSON, misses a required field, or carries a key the app does not know. Compare it against
[The file format](#the-file-format).

**Prices or dividend announcements do not update**
Check the API key under **Settings**, the provider's plan limits, and whether the security's price configuration is enabled under **Edit
Security → Historical Prices**.

**The Add Transaction dialog says *AI is switched off — enable it in Settings***
No model is active. Download one and press **Activate** under **Settings → AI**, see [AI features](#ai-features).

**A PDF import fails or fills the form with wrong values**
The message names what went wrong; `traquity.log` carries the document text, the model's answer and the prompt file that was used. A
larger model usually reads a difficult document better, and the instructions themselves can be replaced — see
[Adjusting the PDF import prompt](#adjusting-the-pdf-import-prompt).

**`traquity.log` says *Refused a connection to 127.0.0.1:…* or *No trusted connection to 127.0.0.1:…***
Something other than TraQuity's own backend responded on that port, and the app sent it nothing. Close the program that occupies the port,
which can also be a second TraQuity, and start the app again.

**`traquity.log` says *Java … does not support the TLS key exchange X25519MLKEM768***
The Java runtime is older than 25.0.5. Update it, or use **Download Corretto** in the configuration screen.

**Java verification fails in the configuration screen**
The configured path does not point at a runnable `java`. Pick another one with **Custom path…**, switch to **Automatic**, or use **Download
Corretto**.

`traquity.log` sits next to `traquity.config.json` (see [The configuration file](#the-configuration-file)) and is rewritten on every start,
so reproduce a problem first and read the log afterwards.
