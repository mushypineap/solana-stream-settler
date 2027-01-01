/**
 * Core Type Definitions for solana-stream-settler
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement emitted by a payee for an x402-protected resource.
 *
 * Describes the exact payment a payer must satisfy before the resource is
 * served. All monetary values are expressed in the smallest unit of
 * `tokenAddress` (for example, lamports for SOL or base units for SPL tokens).
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier. Currently always `"x402"`. */
  scheme: "x402";
  /** Target Kite network the payment must settle on. */
  network: "kite-testnet" | "kite-mainnet";
  /** Numeric EVM chain ID; `2368` for Kite Testnet. */
  chainId: number; // 2368 for Kite Testnet
  /** Address of the payee that must receive the payment. */
  payee: string;
  /** Amount due, in the smallest unit of `tokenAddress`. */
  amount: bigint;
  /** Token contract/mint address used for settlement. */
  tokenAddress: string;
  /** Unique nonce preventing replay of this requirement. */
  nonce: string;
  /** Unix timestamp (seconds) after which the requirement is no longer valid. */
  expiry: number;
}

/**
 * Proof that an x402 payment requirement was fulfilled.
 *
 * Produced after a payment is broadcast and (optionally) confirmed on-chain.
 * `amount` uses the same smallest-unit convention as
 * {@link X402PaymentRequirement.amount}.
 */
export interface X402Receipt {
  /** Unique identifier for this receipt. */
  receiptId: string;
  /** Address that funded the payment. */
  payer: string;
  /** Address that received the payment. */
  payee: string;
  /** Settled amount, in the smallest unit of the payment token. */
  amount: bigint;
  /** Transaction signature proving the payment. */
  signature: string;
  /** Unix timestamp (seconds) when the receipt was created. */
  timestamp: number;
  /** Block number of the confirming transaction, when available. */
  blockNumber?: number;
}

/**
 * Runtime configuration for a streaming settlement agent.
 */
export interface AgentConfig {
  /** Stable identifier for the agent. */
  agentId: string;
  /** On-chain account address the agent settles from. */
  accountAddress: string;
  /** RPC endpoint used for submission and confirmation. */
  rpcEndpoint: string;
  /**
   * Accumulated amount (smallest token unit) that triggers a settlement
   * batch once reached.
   */
  settlementThreshold: bigint;
  /** Maximum time in milliseconds to wait for an RPC or settlement response. */
  timeoutMs: number;
}

/**
 * Audit record for a single agent execution and its settlement outcome.
 */
export interface ExecutionRecord {
  /** Unique identifier for the execution. */
  id: string;
  /** Lifecycle status: pending, verified on-chain, or failed. */
  status: "PENDING" | "VERIFIED" | "FAILED";
  /** Unix timestamp (seconds) when the execution was recorded. */
  timestamp: number;
  /** Digest of the request payload, used to detect tampering. */
  payloadDigest: string;
  /** Settlement receipt, present once payment has been verified. */
  receipt?: X402Receipt;
}
