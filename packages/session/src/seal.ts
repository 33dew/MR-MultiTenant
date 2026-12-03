import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export interface Sealer {
  seal: (value: string, context?: string) => string;
  open: (sealed: string, context?: string) => string | null;
}

export function createSealer(secret: string, purpose: string): Sealer {
  const key = createHash("sha256").update(`${purpose}:${secret}`).digest();

  return {
    seal(value, context = "") {
      const iv = randomBytes(IV_BYTES);
      const cipher = createCipheriv(ALGORITHM, key, iv);
      cipher.setAAD(Buffer.from(context, "utf8"));
      const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);

      return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
    },
    open(sealed, context = "") {
      const bytes = Buffer.from(sealed, "base64url");

      if (bytes.length <= IV_BYTES + TAG_BYTES) {
        return null;
      }

      try {
        const decipher = createDecipheriv(ALGORITHM, key, bytes.subarray(0, IV_BYTES));
        decipher.setAuthTag(bytes.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
        decipher.setAAD(Buffer.from(context, "utf8"));

        return Buffer.concat([
          decipher.update(bytes.subarray(IV_BYTES + TAG_BYTES)),
          decipher.final(),
        ]).toString("utf8");
      } catch {
        return null;
      }
    },
  };
}
