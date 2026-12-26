import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";

export function signManifest(manifestPath, privateKeyPath) {
  const data = readFileSync(manifestPath);
  const privateKey = createPrivateKey(readFileSync(privateKeyPath, "utf8"));
  if (privateKey.asymmetricKeyType !== "ed25519") throw new Error("Manifest signing requires an Ed25519 private key");
  return {
    signature_version: "1.0",
    algorithm: "Ed25519",
    manifest: basename(manifestPath),
    signature: sign(null, data, privateKey).toString("base64")
  };
}

export function verifyManifestSignature(signaturePath, publicKeyPath) {
  const envelope = JSON.parse(readFileSync(signaturePath, "utf8"));
  if (envelope.algorithm !== "Ed25519" || !envelope.manifest || !envelope.signature) {
    throw new Error("Invalid signature envelope");
  }
  const manifestName = envelope.manifest;
  if (
    typeof manifestName !== "string"
    || isAbsolute(manifestName)
    || manifestName.includes("..")
    || manifestName.includes("/")
    || manifestName.includes("\\")
  ) {
    throw new Error("Signature envelope manifest must be a plain filename");
  }
  const manifestPath = resolve(dirname(signaturePath), manifestName);
  if (manifestPath !== join(resolve(dirname(signaturePath)), manifestName)) {
    throw new Error("Signature envelope manifest must be a plain filename");
  }
  const publicKey = createPublicKey(readFileSync(publicKeyPath, "utf8"));
  if (publicKey.asymmetricKeyType !== "ed25519") {
    throw new Error("Manifest verification requires an Ed25519 public key");
  }
  const signature = decodeEd25519Signature(envelope.signature);
  const valid = verify(null, readFileSync(manifestPath), publicKey, signature);
  if (!valid) throw new Error("Manifest signature verification failed");
  return { valid: true, manifest: manifestPath, algorithm: envelope.algorithm };
}

function decodeEd25519Signature(value) {
  if (typeof value !== "string" || value.length === 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    throw new Error("Invalid signature envelope");
  }
  const signature = Buffer.from(value, "base64");
  if (signature.length !== 64 || signature.toString("base64") !== value) {
    throw new Error("Invalid signature envelope");
  }
  return signature;
}
