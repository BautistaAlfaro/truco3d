# Offline Git secret signature preflight

Run the scanner and its tests:

    node --test scripts/scan-tracked-secrets.test.mjs
    node scripts/scan-tracked-secrets.mjs --json

The script reads **tracked Git files only**, filters binary and very large files, then flags high-confidence signatures (PEM private keys, GitHub personal tokens, Stripe live keys, AWS access IDs, Slack tokens). It prints **file, line and category only**; matched secret values are never displayed.

This does **not** prove that a repository contains no secrets. It cannot detect arbitrary new key formats, exposed environment variables at Vercel/Render, untracked local files or credentials accidentally embedded in built assets.

If a real credential was committed at any time, **rotate/revoke it**. Deleting it from the newest commit is not sufficient to neutralize a leaked key.

Run this before a merge/deploy, and enable your repository host's own secret scanning where available. This PR does not upload files, use external services or mutate .gitignore.
