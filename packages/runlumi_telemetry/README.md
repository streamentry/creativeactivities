# runlumi_telemetry (vendored)

Copy of `sdk/dart` from RunLumi/telemetry. `lib/` is byte-for-byte the source
at commit `bae0f68` (the last commit that touched `sdk/dart`), which is merged
to that repository's main branch (PR #4, merge commit `ea8bea2`; main was at
`8ec924a` when this was re-checked on 2026-12-19, with no change to `sdk/dart`).
Tests and the shared vector live in that repository (`sdk/dart/test`,
`sdk/protocol/vector.json`). Do not edit here. To update, copy `lib/` again and
change the commit above.

How this app uses it, including the default-on policy and the off switch:
`docs/specs/telemetry.md`. This is the only package or file that talks to the
network (`tests/test_network_boundary.py`).
