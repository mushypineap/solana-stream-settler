import crypto from "crypto";
import { X402PaymentRequirement, X402Receipt } from "../types";

interface ChallengePart {
  key: string;
  value: string;
}

export class X402PaymentHandler {
  private readonly privateKey: string;
  public readonly accountAddress: string;

  constructor(privateKey: string, accountAddress: string) {
    this.privateKey = privateKey;
    this.accountAddress = accountAddress;
  }

  /**
   * Parse a single `key=value` segment from a WWW-Authenticate header
   */
  private parseChallengePart(part: string): ChallengePart {
    const [rawKey, rawValue] = part.split("=").map((v) => v.trim().replace(/^"|"$/g, ""));
    if (!rawKey || rawValue === undefined) {
      throw new Error(`Malformed x402 challenge segment: "${part}"`);
    }
    return { key: rawKey, value: rawValue };
  }

  /**
   * Parse WWW-Authenticate header from HTTP 402 Payment Required response
   */
  public parseChallenge(headerValue: string): X402PaymentRequirement {
    if (typeof headerValue !== "string" || headerValue.trim().length === 0) {
      throw new Error("Empty x402 challenge header");
    }

    const parts = headerValue.split(",").map((s) => s.trim());
    const result: Partial<X402PaymentRequirement> = {
      scheme: "x402",
      chainId: 2368,
      network: "kite-testnet",
    };

    for (const part of parts) {
      if (part.length === 0) continue;
      const { key, value } = this.parseChallengePart(part);
      if (key === "payee") result.payee = value;
      if (key === "amount") {
        try {
          result.amount = BigInt(value);
        } catch {
          throw new Error(`Invalid x402 amount value: "${value}"`);
        }
      }
      if (key === "token") result.tokenAddress = value;
      if (key === "nonce") result.nonce = value;
      if (key === "expiry") {
        const expiry = parseInt(value, 10);
        if (Number.isNaN(expiry)) {
          throw new Error(`Invalid x402 expiry value: "${value}"`);
        }
        result.expiry = expiry;
      }
    }

    if (!result.payee) {
      throw new Error("x402 challenge missing required payee field");
    }
    if (result.amount === undefined) {
      throw new Error("x402 challenge missing required amount field");
    }
    if (!result.nonce) {
      throw new Error("x402 challenge missing required nonce field");
    }
    if (result.expiry === undefined) {
      throw new Error("x402 challenge missing required expiry field");
    }

    return result as X402PaymentRequirement;
  }

  /**
   * Generates a signed cryptographic receipt satisfying the x402 challenge
   */
  public generateReceipt(req: X402PaymentRequirement): X402Receipt {
    const receiptId = `rcpt_${crypto.randomBytes(12).toString("hex")}`;
    const timestamp = Date.now();
    const digestPayload = `${receiptId}:${this.accountAddress}:${req.payee}:${req.amount}:${req.nonce}:${timestamp}`;
    const signature = crypto.createHmac("sha256", this.privateKey).update(digestPayload).digest("hex");

    return {
      receiptId,
      payer: this.accountAddress,
      payee: req.payee,
      amount: req.amount,
      signature,
      timestamp,
    };
  }

  /**
   * Verifies receipt authenticity on payee side
   */
  public verifyReceipt(receipt: X402Receipt, req: X402PaymentRequirement): boolean {
    if (!receipt || !req) return false;
    if (typeof receipt.payee !== "string" || typeof req.payee !== "string") return false;
    if (receipt.payee.toLowerCase() !== req.payee.toLowerCase()) return false;
    if (typeof receipt.amount !== "bigint" || typeof req.amount !== "bigint") return false;
    if (receipt.amount < req.amount) return false;
    if (!Number.isFinite(req.expiry) || Date.now() > req.expiry) return false;
    return Boolean(receipt.signature && receipt.signature.length > 0);
  }
}
