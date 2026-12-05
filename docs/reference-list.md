# Reference list

*Last updated 12/04/2026.*

**Every external public reference this repo cites, in one place.**

The rule: **if you cite a URL anywhere in this repo, it belongs here.** The list is the single
place to check whether a claim has a source behind it, and whether that source is one we would be
happy to show a reader.

Links to this repo itself are excluded: those are internal cross-references, not sources. The
script below works out the repo's own `owner/name` at runtime, so nothing here needs editing when
the template is copied, and it keeps working after a repo rename. The self-link filter matches
`github.com/<owner>/<name>` at a path boundary, so an unrelated URL that merely contains the repo's
name is not swallowed.

<details>
<summary>How to regenerate the inventory below</summary>

```sh
# The repo's own name, so self-links can be excluded. Empty before the first
# remote exists; the pipeline then simply skips that exclusion.
REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null \
        || git remote get-url origin 2>/dev/null \
           | sed -E 's#^.*github\.com[:/]##; s#\.git$##')"

grep -rnoE 'https?://[^ )>"`]+' \
  --include='*.md' --include='*.yaml' --include='*.yml' \
  --include='*.js' --include='*.mjs' --include='*.ts' --include='*.tsx' --include='*.html' . \
  | grep -v 'localhost\|127\.0\.0\.1\|vendor/\|playground/\|node_modules/\|\.claude/\|\.sandcastle/\|\.github/workflows/' \
  | grep -v '^\(\./\)\?\.github/PAT-GUARD-SNIPPET\.md:' \
  | sed -E 's/[].,;:)]+$//' \
  | { if [ -n "$REPO" ]; then grep -v "github\.com/$REPO\([/#?]\|$\)"; else cat; fi; } \
  | sed 's|^\./||' \
  | grep -v '^docs/reference-list\.md:' \
  | grep -viE '://(www\.)?(w3\.org|example\.(com|org)|schemas\.[^/]*)/' \
  | grep -v '…\|<\|${' \
  | awk -F: '{ f = $1; sub(/^[^:]*:[0-9]+:/, ""); print $0 "\t" f }' \
  | sort -u \
  | awk -F'\t' '
      { u = $1; f = $2
        if (!(u in seen)) { order[++n] = u; seen[u] = f }
        else { seen[u] = seen[u] ", " f } }
      END { for (i = 1; i <= n; i++) { u = order[i]; print "- <" u ">"; print "  cited in: " seen[u] } }
    '
```

The exclusions and one cleanup each have their own reason. No count is given
because the list grows and a stale number is worse than none:

- **Vendored library files** (`vendor/`): the URLs inside a minified bundle are XML namespaces,
  not references.
- **`playground/`**: gitignored scratch space, and research agents park raw scraped HTML there.
  Every URL in a scraped page would otherwise land in this list as a citation.
- **`node_modules/`**: gitignored, and the third post-install path. The cloud overlay's toolchain drops
  tens of thousands of files there, every one of them somebody else's package with somebody else's
  homepage in it. A single `grep -r` over an installed repo without this line returns a list nobody
  will ever read again.
- **`.claude/`**: worktrees are checkouts of this same repo and would double-count everything.
- **`.sandcastle/`**: the cloud overlay's vendored scripts and prompts, present once the repo
  moves up to `local+cloud`. Their URLs are somebody else's citations, replicated verbatim;
  claiming them here would misattribute them.
- **`.github/workflows/`**: the other half of the cloud overlay. Every GitHub docs link inside
  somebody else's vendored YAML would otherwise report itself as one of our citations.
- **`.github/PAT-GUARD-SNIPPET.md`**: likewise a post-install path. It is shipped by the overlay
  and its URLs are GitHub's own docs, cited inside vendored guidance. Its `./` prefix is optional
  in the pattern on purpose. GNU `grep -r .` prefixes every path with `./`; BSD `grep` on macOS
  does not, and this folder is used on both. Anchored at `^\./` the exclusion worked on Linux and
  silently did nothing on a Mac. That is also why the `sed 's|^\./||'` further down is a no-op
  here and load-bearing there. Leave it in.
- **`docs/reference-list.md` itself**: this file *lists* the URLs, it does not *cite* them.
  Without this exclusion every entry names itself as a source.
- **Namespace and placeholder hosts** (`w3.org`, `example.com`, `schemas.*`): an XML namespace or
  a documentation placeholder is not a source, and both turn up in generated files.
- **Elided and templated URLs**: anything containing `…`, `<` or `${`, i.e. `https://…` in prose,
  `https://github.com/<owner>/<repo>` in an example command, or
  `https://github.com/${UPSTREAM_REPO}/compare/…` inside a workflow's shell. Metasyntax, not a
  citation. The `${` form is the one that escapes a filter written only for angle brackets.

The cleanup: trailing `.,;:)]` is stripped, because a URL at the end of a sentence otherwise gets
the full stop glued to it and appears twice in the inventory. Two details of that one line are
load-bearing and were both got wrong first time round:

- **`]` comes first inside the brackets**: `[].,;:)]`, not `[.,;:)\]]`. A backslash is *literal*
  inside a POSIX bracket expression, not an escape, so the second form closes the class early and
  compiles to "one or more literal `]`". It silently strips nothing else, which looks exactly like
  a script that works until a URL happens to end a sentence.
- **It runs before the self-link exclusion**, not after. The exclusion matches the repo's own name
  at a path boundary, and a glued-on full stop is not a path boundary, so a self-link written as
  bare prose (`…: https://github.com/owner/repo.`) slips past the filter and lands in the
  inventory as though it were a source.
</details>

---

## The inventory

- <https://alice.btc.calendar.opentimestamps.org>
  cited in: packages/server/src/ots.test.ts, packages/server/test/fixtures.ts
- <https://a.pool.eternitywall.com>
  cited in: packages/server/src/anchoring.ts
- <https://a.pool.opentimestamps.org>
  cited in: packages/server/src/anchoring.ts, packages/server/test/fixtures.ts
- <https://arxiv.org/abs/2611.33741>
  cited in: research/anthropic-flash-proof.md
- <https://bob.btc.calendar.opentimestamps.org>
  cited in: packages/server/src/ots.test.ts, packages/server/test/fixtures.ts
- <https://b.pool.opentimestamps.org>
  cited in: packages/server/src/anchoring.ts, packages/server/test/fixtures.ts
- <https://btc.calendar.catallaxy.com>
  cited in: packages/server/src/ots.test.ts, packages/server/test/fixtures.ts
- <https://drive.google.com/drive/u/0/folders/1X4u-cUThruR5FoSqkbaUmjMYeOZRBj1k>
  cited in: docs/transcripts/README.md
- <https://evil.example>
  cited in: packages/server/src/app.test.ts
- <https://finney.calendar.eternitywall.com>
  cited in: packages/server/src/ots.test.ts, packages/server/test/fixtures.ts
- <https://github.com/anthropics/FlashProve/blob/main/guide/known-limits.md>
  cited in: research/anthropic-flash-proof.md
- <https://github.com/anthropics/FlashProve/blob/main/guide/what-is-proved.md>
  cited in: research/anthropic-flash-proof.md
- <https://github.com/anthropics/FlashProve/blob/main/integrations/LIMITS.md>
  cited in: research/anthropic-flash-proof.md
- <https://github.com/anthropics/FlashProve/blob/main/integrations/README.md>
  cited in: research/anthropic-flash-proof.md
- <https://github.com/anthropics/FlashProve/blob/main/paper/paper.pdf>
  cited in: research/anthropic-flash-proof.md
- <https://github.com/anthropics/FlashProve>
  cited in: research/anthropic-flash-proof.md
- <https://mempool.space/mempool-block/0>
  cited in: packages/web/app/components/questions-view.tsx
- <https://nodejs.org/>
  cited in: README.md
- <https://opentimestamps.org>
  cited in: README.md
- <https://opentimestamps.org/>
  cited in: README.md
- <https://pipx.pypa.io/>
  cited in: README.md
- <https://platform.claude.com/docs/en/release-notes/overview>
  cited in: research/anthropic-flash-proof.md
- <https://pnpm.io/>
  cited in: README.md
- <https://proof-of-purpose.arun02139.workers.dev/api/submissions>
  cited in: README.md
- <https://proof-of-purpose.arun02139.workers.dev>
  cited in: CLAUDE.md, README.md
- <https://www.anthropic.com/constitution>
  cited in: packages/web/app/components/model-view.tsx
- <https://www.anthropic.com/document/flashprove-technical-report>
  cited in: research/anthropic-flash-proof.md
- <https://www.anthropic.com/research/claudes-constitution>
  cited in: README.md
- <https://www.anthropic.com/research/confidential-inference-trusted-vms>
  cited in: research/anthropic-flash-proof.md
- <https://www.anthropic.com/research/provable-inference>
  cited in: research/anthropic-flash-proof.md
- <https://www.anthropic.com/responsible-scaling-policy/roadmap>
  cited in: research/anthropic-flash-proof.md
- <https://www.anthropic.com/responsible-scaling-policy/updates>
  cited in: research/anthropic-flash-proof.md
