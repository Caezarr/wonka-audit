import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { signManifest, verifyManifestSignature } from "../src/lib/signature.js";

function signedManifestFixture() {
  const dir = mkdtempSync(join(tmpdir(), "wonka-signature-"));
  const manifest = join(dir, "manifest.json");
  const privatePath = join(dir, "private.pem");
  const publicPath = join(dir, "public.pem");
  const signaturePath = join(dir, "manifest.signature.json");
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  writeFileSync(privatePath, privateKey.export({ type: "pkcs8", format: "pem" }));
  writeFileSync(publicPath, publicKey.export({ type: "spki", format: "pem" }));
  writeFileSync(manifest, JSON.stringify({ audit: "valid" }));
  writeFileSync(signaturePath, JSON.stringify(signManifest(manifest, privatePath)));
  return { dir, manifest, privatePath, publicPath, signaturePath };
}

test("Ed25519 signatures detect modified audit manifests", () => {
  const { manifest, publicPath, signaturePath } = signedManifestFixture();
  assert.equal(verifyManifestSignature(signaturePath, publicPath).valid, true);
  writeFileSync(manifest, JSON.stringify({ audit: "modified" }));
  assert.throws(() => verifyManifestSignature(signaturePath, publicPath), /verification failed/);
});

test("verifyManifestSignature rejects non-Ed25519 public keys", () => {
  for (const [algorithm, options] of [
    ["rsa", { modulusLength: 2048 }],
    ["ec", { namedCurve: "P-256" }]
  ]) {
    const { publicPath, signaturePath } = signedManifestFixture();
    const { publicKey } = generateKeyPairSync(algorithm, options);
    writeFileSync(publicPath, publicKey.export({ type: "spki", format: "pem" }));
    assert.throws(
      () => verifyManifestSignature(signaturePath, publicPath),
      /Ed25519/,
      `expected rejection for ${algorithm} public key`
    );
  }
});

test("verifyManifestSignature rejects malformed and short signatures", () => {
  for (const signature of ["not-valid-base64!!!", "AA==", Buffer.alloc(32).toString("base64")]) {
    const { publicPath, signaturePath } = signedManifestFixture();
    const envelope = JSON.parse(readFileSync(signaturePath, "utf8"));
    writeFileSync(signaturePath, JSON.stringify({ ...envelope, signature }));
    assert.throws(
      () => verifyManifestSignature(signaturePath, publicPath),
      /Invalid signature envelope/,
      `expected rejection for signature=${signature}`
    );
  }
});

test("verifyManifestSignature rejects path traversal in envelope.manifest", () => {
  for (const manifestName of ["../secret.json", "/etc/passwd", "nested/relative/manifest.json"]) {
    const { publicPath, signaturePath } = signedManifestFixture();
    const envelope = JSON.parse(readFileSync(signaturePath, "utf8"));
    writeFileSync(signaturePath, JSON.stringify({ ...envelope, manifest: manifestName }));
    assert.throws(
      () => verifyManifestSignature(signaturePath, publicPath),
      /plain filename/,
      `expected rejection for manifest=${manifestName}`
    );
  }
});
