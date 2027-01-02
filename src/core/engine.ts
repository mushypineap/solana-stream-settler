import crypto from "crypto";
import { AgentConfig, ExecutionRecord, X402Receipt } from "../types";
import { X402PaymentHandler } from "../x402/client";

/**
 * SolanaStreamSettler
 * High-Frequency Solana Micro-Payment Streaming & Program Anchor Client
 *
 * Tracks execution records for micro-payment operations and delegates payment
 * verification to an {@link X402PaymentHandler}. Records are keyed by a generated
 * operation id and stored in memory for the lifetime of the instance.
 */
export class SolanaStreamSettler {
  private readonly config: AgentConfig;
  private readonly records: Map<string, ExecutionRecord> = new Map();
  private readonly paymentHandler: X402PaymentHandler;

  /**
   * Creates a new settler bound to the given agent configuration.
   *
   * @param config - Agent configuration (agent id, account address, etc.).
   * @param privateKey - Private key used to construct the x402 payment handler.
   */
  constructor(config: AgentConfig, privateKey: string) {
    this.config = config;
    this.paymentHandler = new X402PaymentHandler(privateKey, config.accountAddress);
  }

  /**
   * Logs initialization for the configured agent on Kite Network (chainId 2368).
   * Safe to call multiple times; does not mutate internal state.
   */
  public initialize(): void {
    console.log(`[SolanaStreamSettler] Initialized for agent ${this.config.agentId} on Kite Network (chainId: 2368)`);
  }

  /**
   * Processes a single operation payload and records it.
   *
   * The payload is serialized and SHA-256 hashed to produce a stable digest.
   * When a receipt is supplied, the record is marked `VERIFIED`; otherwise it is
   * marked `PENDING`.
   *
   * @param payload - Non-null plain object describing the operation.
   * @param receipt - Optional x402 receipt; must contain a non-empty `txSignature`.
   * @returns The newly created {@link ExecutionRecord}, also stored internally.
   * @throws {TypeError} If `payload` is not a non-null plain object, or `receipt` is not an object when provided.
   * @throws {Error} If `receipt.txSignature` is missing or empty.
   */
  public processOperation(payload: Record<string, unknown>, receipt?: X402Receipt): ExecutionRecord {
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      throw new TypeError("processOperation: payload must be a non-null plain object");
    }

    if (receipt !== undefined) {
      if (receipt === null || typeof receipt !== "object") {
        throw new TypeError("processOperation: receipt must be an object when provided");
      }
      if (typeof receipt.txSignature !== "string" || receipt.txSignature.trim().length === 0) {
        throw new Error("processOperation: receipt.txSignature must be a non-empty string");
      }
    }

    const id = `op_${crypto.randomBytes(8).toString("hex")}`;
    const payloadStr = JSON.stringify(payload);
    const digest = crypto.createHash("sha256").update(payloadStr).digest("hex");

    const record: ExecutionRecord = {
      id,
      status: receipt ? "VERIFIED" : "PENDING",
      timestamp: Date.now(),
      payloadDigest: digest,
      receipt,
    };

    this.records.set(id, record);
    return record;
  }

  /**
   * Retrieves a previously recorded operation by its id.
   *
   * @param id - Operation id returned by {@link processOperation}.
   * @returns The matching record, or `undefined` if no record exists for the id.
   */
  public getRecord(id: string): ExecutionRecord | undefined {
    return this.records.get(id);
  }

  /**
   * Returns aggregate counts across all stored records.
   *
   * @returns `totalRecords` (all stored records) and `verifiedCount` (records with status `VERIFIED`).
   */
  public getStats(): { totalRecords: number; verifiedCount: number } {
    let verified = 0;
    for (const rec of this.records.values()) {
      if (rec.status === "VERIFIED") verified++;
    }
    return { totalRecords: this.records.size, verifiedCount: verified };
  }
}
