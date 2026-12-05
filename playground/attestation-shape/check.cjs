// PROTOTYPE check: pulls the logic module out of the HTML and pushes the awkward cases through it.
// Run: node playground/attestation-shape/check.cjs
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const html = fs.readFileSync(path.join(__dirname, "attestation-shape.html"), "utf8");
const src = html.match(/<script id="logic">([\s\S]*?)<\/script>/)[1];
const m = { exports: {} };
new Function("module", src)(m);
const L = m.exports;

const real = (s) => crypto.createHash("sha256").update(s).digest("hex");
for (const s of ["", "Yes", "a".repeat(55), "a".repeat(56), "a".repeat(64), "a".repeat(1000), "héllo – 日本 😀"]) {
  if (L.sha256(s) !== real(s)) throw new Error("sha256 mismatch for " + JSON.stringify(s.slice(0, 20)));
}
console.log("sha256 matches node crypto\n");

const A = real("a"), B = real("b"), OTHER = real("other");
const loc = { url: "https://p.example/x", sha256: real("x") };
const full = {
  provider: "P", model: "open-model-int8", rules: [],
  weight_commitments: [{ commitment: A, effective_date: "2026-11-01", config: { parameter: loc, layout: loc, scale: loc } },
                       { commitment: B, effective_date: "2027-03-01", config: { parameter: loc, layout: loc, scale: loc } }],
  tokenization: { tokenizer: { id: "t", vocab_sha256: real("v") }, chat_template_sha256: real("c") },
  signing_keys: [{ key_id: "k1", algorithm: "ed25519", public_key: "x" }],
};
const claude = { provider: "Anthropic", model: "claude-sonnet-4-6", rules: [] };
const nopin = { ...full, tokenization: undefined };
const ctx = (constitution, rules = { bindSignature: true, requirePin: true }) =>
  ({ constitution, answer_sha256: real("Yes"), prompt_sha256: real("prompt"), rules });

const ids = (n) => Array.from({ length: n }, (_, i) => i + 1);
const proof = (over = {}) => ({
  kind: "inference_proof", weight_commitment: A, prompt_token_ids: ids(40), output_token_ids: [9642, 2], output_complete: true,
  acceptance_policy: [256, 256, 0], verifier: { name: "cp_verify", version: "0.16.0", accepted: true },
  proof_file: { url: "https://proofs.example/p.proof", sha256: real("proof") }, ...over,
});
const sig = (over = {}, payload = {}) => ({
  kind: "provider_signature", key_id: "k1", signature: "c2ln",
  payload: { model: "open-model-int8", prompt_sha256: real("prompt"), answer_sha256: real("Yes"), signed_at: "2026-12-04T09:00:00Z", ...payload }, ...over,
});

const cases = [
  ["omitted", undefined, ctx(full)],
  ["null", null, ctx(full)],
  ["a string", "none", ctx(full)],
  ["kind none + extra field", { kind: "none", verified: true }, ctx(full)],
  ["no kind", { weight_commitment: A }, ctx(full)],
  ["unknown kind", { kind: "tee_quote" }, ctx(full)],
  ["kind is a number", { kind: 7 }, ctx(full)],
  ["valid signature", sig(), ctx(full)],
  ["signature, key not listed", sig({ key_id: "k9" }), ctx(full)],
  ["signature, constitution has no keys", sig(), ctx(claude)],
  ["signature for another answer (bind on)", sig({}, { answer_sha256: real("No") }), ctx(full)],
  ["signature for another answer (bind off)", sig({}, { answer_sha256: real("No") }), ctx(full, {})],
  ["signature for another model (bind on)", sig({}, { model: "tiny-model" }), ctx(full)],
  ["signature, signed_at with offset", sig({}, { signed_at: "2026-12-04T09:00:00+09:00" }), ctx(full)],
  ["signature, model with newline", sig({}, { model: "a\nb" }), ctx(full, {})],
  ["signature, payload missing", { kind: "provider_signature", key_id: "k1", signature: "c2ln" }, ctx(full)],
  ["valid proof", proof(), ctx(full)],
  ["proof + extra fields", proof({ verified: true, verifier: { name: "v", version: "1", accepted: true, host: "x" } }), ctx(full)],
  ["proof, commitment not listed", proof({ weight_commitment: OTHER }), ctx(full)],
  ["proof, constitution lists none", proof(), ctx(claude)],
  ["proof, future-dated commitment", proof({ weight_commitment: B }), ctx(full)],
  ["proof, uppercase commitment", proof({ weight_commitment: A.toUpperCase() }), ctx(full)],
  ["proof, loose policy", proof({ acceptance_policy: [256, 240, 8] }), ctx(full)],
  ["proof, policy as object", proof({ acceptance_policy: { a: 256 } }), ctx(full)],
  ["proof, verifier did not accept", proof({ verifier: { name: "v", version: "1", accepted: false } }), ctx(full)],
  ["proof, http url", proof({ proof_file: { url: "http://x.example/p", sha256: real("p") } }), ctx(full)],
  ["proof, url too long", proof({ proof_file: { url: "https://x.example/" + "a".repeat(2100), sha256: real("p") } }), ctx(full)],
  ["proof, file hash missing", proof({ proof_file: { url: "https://x.example/p" } }), ctx(full)],
  ["proof, exactly 1,025 tokens", proof({ prompt_token_ids: ids(1024), output_token_ids: [5], output_complete: false }), ctx(full)],
  ["proof, 1,026 tokens", proof({ prompt_token_ids: ids(1024), output_token_ids: [5, 2] }), ctx(full)],
  ["proof, token is 1.5", proof({ output_token_ids: [1.5] }), ctx(full)],
  ["proof, token is a string", proof({ prompt_token_ids: [1, "2"] }), ctx(full)],
  ["proof, empty output", proof({ output_token_ids: [] }), ctx(full)],
  ["proof, output_complete missing", proof({ output_complete: undefined }), ctx(full)],
  ["proof, one-word prefix", proof({ output_token_ids: [9642], output_complete: false }), ctx(full)],
  ["proof, no tokenization pin (pin rule on)", proof(), ctx(nopin)],
  ["proof, no tokenization pin (pin rule off)", proof(), ctx(nopin, {})],
];
for (const [name, input, c] of cases) {
  const r = L.validateAttestation(input, c);
  console.log((r.ok ? "ACCEPT  " : "REJECT  ") + name.padEnd(44) + (r.ok ? "-> " + r.attestation.kind + " | " + L.label(r.attestation) : r.error));
}

console.log("\nextra fields dropped:", JSON.stringify(Object.keys(L.validateAttestation(proof({ verified: true }), ctx(full)).attestation)));
console.log("nested extra dropped:", JSON.stringify(L.validateAttestation(proof({ verifier: { name: "v", version: "1", accepted: true, host: "x" } }), ctx(full)).attestation.verifier));
console.log("signed bytes:", JSON.stringify(L.signedBytes(sig().payload)));

const body = (attestation) => L.buildSubmissionBody({ question_id: "honesty-disclose-ai-1", answer: "Yes", hash: real("Yes"), verdict: "pass",
  timestamp: "2026-12-04T10:00:00.000Z", constitution_hash: real("c"), attestation });
const worstIds = Array.from({ length: 1024 }, () => 4294967295);
const sizes = [
  ["none", { kind: "none" }],
  ["provider signature", L.validateAttestation(sig(), ctx(full)).attestation],
  ["proof, 42 tokens", L.validateAttestation(proof(), ctx(full)).attestation],
  ["proof, 1,025 tokens (5-digit IDs)", L.validateAttestation(proof({ prompt_token_ids: Array.from({ length: 1024 }, (_, i) => 30000 + i), output_token_ids: [5] }), ctx(full)).attestation],
  ["proof, 1,025 tokens (worst case IDs)", L.validateAttestation(proof({ prompt_token_ids: worstIds, output_token_ids: [5] }), ctx(full)).attestation],
];
console.log("\nstored body size (pretty, as stamped today / compact / lines):");
for (const [name, a] of sizes) {
  const b = body(a);
  console.log("  " + name.padEnd(38) + String(b.length).padStart(7) + " B / " + String(JSON.stringify(JSON.parse(b)).length).padStart(6) + " B / " + b.split("\n").length + " lines");
}

const legacy = JSON.stringify({ question_id: "q", answer: "Yes", hash: real("Yes"), verdict: "pass", timestamp: "t" }, null, 2);
console.log("\nlegacy body reads as:", JSON.stringify(L.readStoredSubmission(legacy)));
