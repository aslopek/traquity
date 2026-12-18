# Contributing

Thanks for your interest in TraQuity!

**Feature requests and bug reports are very welcome** — please open a GitHub issue. For bugs,
include what you did, what you expected, and what happened instead; the log file
(`traquity.log`, in a `traquity` folder in your home directory) often helps.

Please refer to [SECURITY.md](./SECURITY.md) for guidance on how to report vulnerabilities.

**Pull requests, however, are not accepted.** This is a deliberate choice, not a lack of
appreciation: TraQuity doubles as a showcase of my personal work, so I want every line in
this repository to be my own — and accepting outside code would also raise copyright and
licensing questions I'd rather avoid entirely.

The best way to influence the project is a well-described issue.

## Forking

You may fork this repo at any time in accordance with the [LICENSE](./LICENSE) and the name and logo exception in [NOTICE](./NOTICE).

A fork that ships its own builds should point the update check to its own repository. Otherwise the fork's users get offered the
releases of this repository, which replace the fork's build with the original app. The repository is hard-coded in:

- `traquity-client-angular/electron/update/release-lookup.js`
- `traquity-client-angular/electron/update/verify-release-archive.js`

The GitHub link in the app header (`traquity-client-angular/src/app/header/header.component.html`) points to this repository as well.
