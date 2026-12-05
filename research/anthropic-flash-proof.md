# Anthropic "flash proof" (FlashProve) and its fit for Proof of Purpose

*Last updated 12/04/2026.*

## Verdict

- The thing exists. The real name is **FlashProve**, not "flash proof". Anthropic's Frontier Red Team published it on 2026-11-02 as an open-source research prototype for "provable inference": a zkSNARK that shows a reply is the output of a committed set of model weights, without revealing the weights [S1][S2].
- Conceptually it is exactly the primitive PoP's "fake signature" slot stands in for, and it is stronger than a signature (a signature proves who said it, FlashProve proves which weights computed it).
- Practically it does **not** plug into PoP today. It proves Llama 4 Maverick, not Claude; it is not offered on the Claude API; the repo is marked "not maintained"; it only covers a quantized integer model under greedy decoding with a 1,024-token context; and there is no published Claude weight commitment to verify against [S1][S2][S3].
- Honest call: a strong fit for PoP's **design and narrative** (replace "providers must sign" with "providers must commit to weights and prove"), and a workable **demo on an open model** if someone has an H100. It is not a fit for auditing production Claude now, and Anthropic has announced no date for that.
- It also leaves two of PoP's open questions untouched: differential routing of audit traffic, and the ZK question in PoP.md (which is about hiding which questions were tested, a different problem).

Confidence that FlashProve is what the owner heard of: high (name match, Anthropic, one month old, same problem space).

## What it is

### Verified from primary sources

| Item | Finding | Source |
|---|---|---|
| Name | FlashProve | [S1][S2] |
| Publisher | Anthropic, Frontier Red Team. Authors: Roy Rinberg and Alex Allain (Anthropic), with Alessandro Chiesa, Miranda Christ, Rahul Dalal, Giacomo Fenzi, Ben Mayer, Guy Weissenberg (EPFL, MIT, StarkWare, RESI, Succinct, fellows programs) | [S1] |
| Date | Post "Progress on provable inference for large language models", 2026-11-02. GitHub repo created 2026-10-30, last push the same day | [S1][S2] |
| Status | Research prototype. Repo description: "A research prototype for zero-knowledge proofs of AI inference. Not maintained." README: "Version 0.16.0 · A research artifact: not maintained, not accepting contributions. · Apache 2.0". The post calls it "intermediate progress, and not a completed research agenda" | [S1][S2] |
| Not a product | No API feature. The Claude Platform release notes have no entry for signed or proven responses (search of the notes, excerpts only; see Open questions) | [S6] |
| Licence | Apache 2.0 for code, Lean proofs and docs. Llama weights are not included | [S1][S2] |

### What it proves, and to whom

- **Statement.** "The committed model produces these output tokens when evaluated" [S1]. The provider first publishes a commitment to its weights (a 64-hex-digit commitment ID), then for each reply produces a proof. Anyone holding the commitment, the prompt and the reply can check it on a CPU without the weights [S1][S2].
- **Verifier.** Any third party: a client, auditor or regulator. The post names independent evaluators and auditors as intended users [S1].
- **What is hidden.** Weights, intermediate values, and which experts ran. The architecture is not hidden [S1].
- **What the verifier must see.** The full prompt and reply as token IDs. A proof "covers token IDs, not text" and "names no client or time" [S3].

### Cryptography and trust assumptions

- A zkSNARK built by compiling an interactive oracle proof with hash functions (code proximity tests, lookup arguments). Hash-based, so the post claims post-quantum security. Security is stated in the random-oracle model [S1].
- Soundness is machine-checked in Lean 4 for a Lean verifier: a false claim is accepted with probability about q/2^124 + 2^-101 after q hash queries, **for exact-match (greedy) claims only**. The C++ verifier people actually run (`cp_verify`) and the CUDA prover are tested against the protocol, not proved [S2][S3].
- No trusted hardware and no trusted setup are mentioned. The trust that remains is in the commitment: "The provider chooses the model. A yes does not say whose weights they are ... or which real model it is. A provider can commit to any model it likes, a small or degenerate one included." The commitment ID must come "from a party you trust, never from the server being checked" [S2][S3].

### Limits that matter

- **Integer model, greedy decoding.** The proof is about a quantized fixed-point model picking the top token. In one measurement the integer model's top token differed from the floating-point model's at 6.81% of positions (measured with a Python implementation of the integer model, not the prover itself) [S3]. Sampled (temperature above 0) replies are outside exact match.
- **The looser "clipped-gap" policy is weak.** It is the policy real serving is expected to use, yet "`WITHIN LIMITS` does not say the reply is the model's"; in one test 28 of 32 replies with a token swapped still passed. The project's advice: "if you cannot assess them, accept only exact match" [S3].
- **Context limit** of 1,024 tokens [S1].
- **Cost.** Proving takes about 72 times as long as vLLM serving for the same 24 requests (about 94 times at the highest load tested), about 110 tokens/second proving on one H100, proofs about 19 MB per 1,024-token request, verification 17 to 21 seconds on CPU, a one-off commitment phase of about 39 minutes [S1].
- **Post-hoc.** Replies leave before proofs exist; proofs are made in batches afterwards [S1][S4].
- **Only one model tested:** Llama 4 Maverick (400B parameters) in a third-party 4-bit conversion [S1].

### What a developer runs

- Verifier side (cheap): `verifier/build.sh`, then `bin/cp_verify CONFIG_DIR PUBLIC_KEY_DIR REQUEST_FILE TOKEN_FILE PROOF_FILE -id COMMITMENT_ID`, exit 0 with last line `YES` means accepted under exact match. A Python wrapper, `integrations/check_proof.py`, and an example client, `integrations/ask_and_check.py`, ship in the repo. Needs Linux, g++ 13+, under 2 GB RAM [S2][S4].
- Provider side (expensive): `cp_commit` and `cp_prove`, on one dedicated NVIDIA H100 80 GB with CUDA 13.2 and 280 to 330 GB of host RAM for full size. A vLLM middleware example (`integrations/proof_middleware.py`) is "not hardened for production" [S2][S4].

### Relation to what Anthropic runs on Claude

- Anthropic's Frontier Safety Roadmap set a goal of a provable-inference prototype by 2026-09-30. The FlashProve post says that goal was met "through a separate but related project, which signs our inference traffic and recomputes inference on a trusted server"; FlashProve "pursues the same objective by a different method" [S1].
- The roadmap update of 2026-10-19 says signing is rolled out on "all of our internal token traffic", that it caught one rare benign integrity glitch, and renames the goal "inference verification". It does not mention customer traffic, external auditors, or a next dated milestone [S5].
- So: Anthropic does sign and recompute Claude inference internally, but nothing an outside auditor can verify is exposed. This is verified as absent from the pages read, not as a stated refusal.

### Inferred, not stated

- A hidden system prompt would have to be disclosed to the verifier (or be absent), because the verifier builds the request file from all prompt tokens. The post does not discuss system prompts.
- Some secondary coverage says Anthropic has "no plans to deploy" FlashProve. I did not find that sentence in the post; the primary evidence is the "not maintained" label and the absence of any deployment plan [S1][S2].

### Name conflation check

- "Flash Proof" / "FlashProof" as an Anthropic name: **not found**. All hits resolve to FlashProve.
- **FlashProve-Next** (arXiv 2611.33741, 2026-11-25) is a single-author preprint by Liang Song with no stated affiliation and no Anthropic authorship. It borrows the name and claims proofs for closed-weight production APIs in 1.49 s. It is not Anthropic's work and its claims are unreviewed; treat it as not confirmed and not what was meant [S7].
- Older nearest Anthropic candidate, clearly different: "Confidential Inference via Trusted Virtual Machines" (2025-06-18, with Pattern Labs), a research sketch about TPM attestation of a model loader to a keyserver. It protects weights and user data; it does not prove outputs to auditors. Not what was meant [S8].

## Fit analysis against PoP

### Where it would plug in

| PoP component | Today | With FlashProve-style proofs |
|---|---|---|
| `packages/shared/src/types.ts`, `EvalResult.fake_signature` and `AuditorSubmission.signature` | A fake string | Replace with an inference-proof reference: `commitment_id`, proof hash (the 19 MB proof itself stays off-chain), acceptance policy (`exact-match` only), covered token range, verifier version |
| `packages/shared/src/types.ts`, `Constitution` | `provider`, `model` (a name) | Add `weight_commitment_id` plus the three public config files' hashes. This is the strongest fit: FlashProve says the commitment must come from a trusted, server-independent place, and PoP's design anchors the constitution hash on Bitcoin (PoP.md step 1; the prototype anchors submissions only). Anchoring the commitment next to the constitution binds "these rules" to "these weights" |
| `packages/cli/src/index.ts` (the fake-signature step and the API call at `max_tokens: 1024`) | Calls the Claude API, attaches fake signature | Call a proving endpoint, fetch the proof, run `cp_verify` or `check_proof.py` locally, record the result |
| `packages/server/src/app.ts`, `POST /api/submissions` | Accepts `question_id`, `answer`, `hash`; trusts the auditor's answer | Accept a proof (or its hash plus a URL) and refuse or flag submissions without an accepted proof. Note the Worker cannot run `cp_verify` (a native C++ binary, 17 to 21 s, 19 MB input), so verification would need a separate verifier service or stay client-side with the proof hash anchored |
| `packages/server/src/anchoring.ts`, `ots.ts` | Stamps the submission JSON | Unchanged. Include the proof hash and commitment ID in the stamped body. Useful, since a FlashProve proof "names no client or time" and OpenTimestamps supplies the time |
| `packages/server/migrations/0001_submissions.sql` | `body`, `ots` | Add columns or body fields for proof hash, commitment ID, verify status |
| `packages/web/app` submission form | Answer + hash fields | Add proof upload or proof-hash field and a verified badge |
| PoP.md open question 5 (non-determinism) | Open | Partly answered: exact-match proofs are over greedy decoding, so a proven answer is the deterministic answer of the committed integer model. One accepted proof of a wrong first token is a confirmed violation, no "3 of 5" voting needed |

Points in favour:

- PoP answers are one word. Only the first output token needs proving, and FlashProve proofs are per token over a chosen range, so the cheapest case applies.
- Constitution prompts are short, well inside the 1,024-token limit (true for the current 16 prompts; a long system prompt would break this).
- PoP is already deterministic string match, which lines up with exact-match greedy proofs rather than the weak clipped-gap policy.
- PRD story 19 ("As an AI company, I want to cryptographically sign my API responses") is the same requirement, and FlashProve is a stronger answer than signing.

### Reasons it may not fit

1. **No Claude.** PoP's constitution targets Claude through the production API. There is no Claude commitment, no proving endpoint, and no stated plan. A PoP build on FlashProve today audits Llama 4 Maverick on your own hardware, where you are both provider and auditor, which proves the plumbing and nothing about any provider [S1][S2].
2. **It proves a different model from the one served.** The proof is about a quantized integer model; normal serving runs the floating-point model, with a measured 6.81% top-token disagreement. A provider could fail a rule in production and pass on the integer model, or the reverse. Yes/No answers with close logits are exactly where this bites [S3][S4].
3. **It does not solve differential routing.** Replies are sent first and proved later, on request. A provider can serve the committed model only for requests that ask for proofs, and something else to ordinary users. A proof says nothing about other traffic. PoP.md step 3 asserts that a provider cannot route audit queries differently, and open question 11 (anti-gaming) doubts it; that gap stays open: only proving all traffic, or unpredictable sampling by a regulator, would close it [S1][S4].
4. **The commitment proves "same weights", not "this is model X".** A provider can commit to any weights. PoP's Bitcoin anchor fixes which commitment is meant, but nothing shows the committed weights are the flagship model. That needs a separate trust step.
5. **Provider cooperation is still required,** as with signing. The cost asked of the provider goes from a cheap signature to roughly 70x to 95x GPU time per proven request. The "signing becomes table stakes" argument in `prd/pop-v1.md` is harder to make at that price, though proving only audited single tokens keeps the absolute cost small.
6. **Sampling and system prompts.** Production chat uses sampling and often a hidden system prompt. Exact match needs greedy decoding and (inferred) a fully disclosed prompt. PoP would have to define audits as "greedy, no hidden prompt", which is not "the normal production API" that PoP.md promises.
7. **Unmaintained prototype.** Not accepting contributions; the C++ verifier is unproved; the docs say their own list of limits "may be incomplete" [S2][S3]. Fine for a demo, a risk as a protocol dependency.
8. **Wrong ZK for PoP.md question 7.** That question is an auditor proving "N tested, K violations" without revealing which. FlashProve hides weights from the auditor; the prompt is public to the verifier. Unrelated.
9. **Bounty on-chain check.** Verification is a 19 MB, multi-second CPU job. It cannot be a Bitcoin spending condition; PoP.md question 2 still needs an off-chain verifier.

### A simpler alternative worth weighing

For "this answer really came from the provider's API", an ordinary provider signature over (model ID, prompt hash, response hash, timestamp) is cheap and already what the PRD describes. It proves less (the provider vouches, it could still have used other weights), but it is deployable. Anthropic's internal signing plus trusted recomputation is closer to this design than to FlashProve [S5]. A reasonable PoP roadmap is: signature now (when any provider offers one), weight-commitment proof as the stated end state, with the type design above able to carry either.

## Open questions

- Will Anthropic expose inference signing or proofs for Claude to customers or auditors? No statement found in either direction [S1][S5].
- The technical report (https://www.anthropic.com/document/flashprove-technical-report) and `paper/paper.pdf` were not read; details here come from the post, the README and the guide pages.
- The release-notes check for "no signed-response API feature" relied on search excerpts of [S6], not a full read of the page.
- Figures from the post [S1] were extracted by an automated page reader; the README and guide quotes [S2][S3][S4] were read directly from the repo.
- Does the 6.81% integer versus float disagreement hold on short Yes/No prompts? Unmeasured; it decides whether limit 2 above is fatal or minor.
- Does FlashProve work for non-MoE architectures? The post says the system assumes a Mixture-of-Experts model [S1].
- FlashProve-Next's claims are unverified and unreviewed [S7].

## Sources

- [S1] Anthropic, "Progress on provable inference for large language models", 2026-11-02: https://www.anthropic.com/research/provable-inference
- [S2] FlashProve repository and README (anthropics/FlashProve): https://github.com/anthropics/FlashProve
- [S3] FlashProve guide, "What is proved" and "Known limits": https://github.com/anthropics/FlashProve/blob/main/guide/what-is-proved.md and https://github.com/anthropics/FlashProve/blob/main/guide/known-limits.md
- [S4] FlashProve integrations README and LIMITS: https://github.com/anthropics/FlashProve/blob/main/integrations/README.md and https://github.com/anthropics/FlashProve/blob/main/integrations/LIMITS.md
- [S5] Anthropic Frontier Safety Roadmap and its updates (2026-10-19 update): https://www.anthropic.com/responsible-scaling-policy/roadmap and https://www.anthropic.com/responsible-scaling-policy/updates
- [S6] Claude Platform release notes: https://platform.claude.com/docs/en/release-notes/overview
- [S7] Liang Song, "FlashProve-Next: Verifiable Inference for Production LLM APIs", arXiv 2611.33741 (not Anthropic): https://arxiv.org/abs/2611.33741
- [S8] Anthropic, "Confidential Inference via Trusted Virtual Machines", 2025-06-18: https://www.anthropic.com/research/confidential-inference-trusted-vms
- Not read, listed for follow-up: technical report https://www.anthropic.com/document/flashprove-technical-report and protocol paper https://github.com/anthropics/FlashProve/blob/main/paper/paper.pdf
