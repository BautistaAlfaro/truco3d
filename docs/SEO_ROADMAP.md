# Organic discovery roadmap

**Goal:** earn relevant visits to Liar's Truco without paid promotion. This is a plan, not a claim that the work below is implemented or that search traffic is guaranteed.

## Start here

1. Fix the production URL signals before requesting indexing.
2. Ship one reviewable work unit per PR. Push each branch so Vercel can provide a preview, run checks, and review that preview before merging.
3. Merge approved PRs to `main` in dependency order. Only the production deployment, not a PR preview, updates `https://truco3d.vercel.app`.
4. Verify the production origin in Search Console and submit its sitemap after the URL signals are correct. The custom `liarsbar.qd.je` domain remains blocked by Vercel's parent-zone ownership check; do not make it the canonical origin yet.

## Verified starting point

- `LT-058` and `LT-059` in `docs/BACKLOG.md` describe the SEO routes and technical signals as done; `LT-063` still includes live Search Console work.
- The deployed site's `robots.txt` and `sitemap.xml` currently point to `https://liarstruco.com`, while at least `/reglas-del-truco` and `/jugar` emit `http://localhost:3000` canonicals. The actual production URL is `https://truco3d.vercel.app`.
- `apps/web/src/app/layout.tsx`, `robots.ts`, and `sitemap.ts` use inconsistent fallback origins when `NEXT_PUBLIC_SITE_URL` is unset.
- The published `main` has both older SEO routes and newer guides. Current feature-branch changes are not automatically present in production.

## Ten PR-sized work units

Each unit targets `main` unless an existing approved PR already owns that exact behavior. Keep authored additions plus deletions at or below 400 lines per PR; include tests and documentation with the behavior they verify.

**PR process prerequisite:** Each new PR needs a linked issue with explicit maintainer approval (`status:approved`) and exactly one `type:*` label. Create the ten issues from the SEO issue form, have the maintainer approve the exact issue numbers, and then open PRs. Do not infer approval from this roadmap or claim a PR is validated based only on a local test run.

| # | Work unit and boundary | Dependency | Focused proof and preview check |
|---|---|---|---|
| 1 | **Correct production origin.** Make metadata, canonical URLs, robots and sitemap use one configured `NEXT_PUBLIC_SITE_URL`; document the Vercel production value. Avoid changing the custom domain before ownership verification. | None | Unit tests for origin resolution; inspect preview HTML, `robots.txt`, and `sitemap.xml`; confirm production after merge. |
| 2 | **Automate crawl-signal smoke checks.** Add a bounded check for HTTP status, canonical host, robots and sitemap consistency against a supplied deployment URL. Do not depend on a private Search Console credential in CI. | 1 | Run the check against a local/preview deployment and require its CI result; verify it fails on the former localhost/wrong-host case. |
| 3 | **Resolve duplicate rules URLs.** Choose one primary rules guide between `/reglas-truco-argentino` and `/reglas-del-truco`; make the other redirect or canonicalize consistently and update internal links/sitemap. Preserve useful content. | 1 | Check both URLs, redirect/canonical, sitemap membership and guide links in the preview. |
| 4 | **Resolve duplicate card-value URLs.** Give `/jerarquia-cartas-truco` and `/valor-de-las-cartas` one clear indexing target without losing the interactive learning path. | 1 | Check both URLs, canonical/redirect, sitemap and internal links. |
| 5 | **Resolve duplicate Envido URLs.** Give `/calculadora-envido` and `/calcular-envido` one indexing target while keeping the working calculator accessible. | 1 | Check both URLs, calculator behavior, canonical/redirect and sitemap. |
| 6 | **Make landing discovery copy evergreen.** Align page title, description, headings and crawlable links with the actual public-beta state; avoid a stale launch-date promise. Keep the cinematic game presentation. | 1 | Test metadata and semantic links; inspect desktop/mobile preview and play CTA. |
| 7 | **Improve the rules guide.** Add concise, accurate examples for bazas, pardas and calls, with direct routes into play and adjacent learning pages. Keep rule claims consistent with `game-core`. | 3 | Content/rule review, route test and browser readability check. |
| 8 | **Improve the card hierarchy guide.** Give the canonical card-value page a complete hierarchy table, worked comparisons and contextual links to Envido and play. | 4 | Compare ordering with `game-core` tests; inspect mobile table legibility. |
| 9 | **Improve the Envido guide.** Add worked examples for same-suit and single-card scoring, plus clear calculator-to-play navigation. | 5 | Compare examples with the engine; test calculator and inspect preview. |
| 10 | **Improve the 2v2 señas guide.** Explain the traditional signals and the game's teammate-only behavior without implying that private gameplay data is public; link to rules and play. | 1 | Review against server privacy contract; test links and inspect preview. |

**Overlap check:** Before implementation, inspect existing open PRs (notably #46, #48, #49 and #51) and reuse/retarget their work where it already covers experiment/preview noindex, structured data or calculator testing. Do not open duplicate PRs to satisfy a count.

## Shared release gate for every PR

- [ ] Approved issue linked; exactly one `type:*` label; focused diff and conventional commit.
- [ ] `pnpm test`, `pnpm -r run typecheck`, `pnpm build`, and `git diff --check` pass, or a specific pre-existing failure is documented.
- [ ] Independent read-only diff review and route-specific browser inspection pass without console/network errors for UI changes.
- [ ] Vercel preview URL is recorded and checked against that PR's acceptance criteria. A preview is not production and may intentionally be `noindex`.
- [ ] Merge is a separate decision; after merge, verify the production deployment and live crawl signals before calling that unit delivered.

## Search Console handoff (`LT-063`)

After PR 1 is live and stable, verify the **URL-prefix property** for `https://truco3d.vercel.app/` using a method available to the project owner, submit `https://truco3d.vercel.app/sitemap.xml`, inspect representative guide URLs, and record indexing/impression/click baselines. Do not submit `liarstruco.com` or `liarsbar.qd.je` until ownership, DNS, canonicals and redirects are actually working. Search Console submission is discovery input, not a promise of indexing or traffic.
