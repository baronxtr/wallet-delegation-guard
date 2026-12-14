# Security policy

## Scope

wallet-delegation-guard is read-only: it sends `eth_chainId` and
`eth_getCode` and never handles private keys, seed phrases, or signatures.
Anyone asking you for a key "to check your delegation" is not this project.

## Reporting a vulnerability

If you find a flaw in this tool — for example a way to make it report a
delegated address as clean, or to make it contact an endpoint the user did
not choose — please report it privately through GitHub's private
vulnerability reporting on this repository (Security tab → Report a
vulnerability) instead of opening a public issue.

Include the version or commit, the input that triggers the issue, and the
output you observed versus what you expected. You should receive an
acknowledgement within seven days. Fixes ship as a patch release with a
CHANGELOG entry crediting the reporter, unless you ask not to be named.

## Supported versions

The latest release on the `main` branch is supported. Older versions receive
fixes only by upgrading.
