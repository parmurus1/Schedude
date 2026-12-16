import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Criptografia das chaves de IA (AES-256-GCM). A chave mestra vem de APP_ENCRYPTION_KEY,
 * que só existe no servidor (nunca NEXT_PUBLIC_). Formato guardado: v1:<iv>:<tag>:<dados> em base64url.
 */
function masterKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY;
  if (!raw || raw.length < 32) throw new Error("APP_ENCRYPTION_KEY ausente ou curta (mínimo 32 caracteres).");
  return createHash("sha256").update(raw).digest();
}

export function encryptionReady(): boolean {
  const raw = process.env.APP_ENCRYPTION_KEY;
  return !!raw && raw.length >= 32;
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", masterKey(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(":");
}

export function decryptSecret(stored: string): string {
  const [v, iv, tag, data] = stored.split(":");
  if (v !== "v1" || !iv || !tag || !data) throw new Error("Formato de chave inválido.");
  const d = createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
}
