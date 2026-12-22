/**
 * End-to-end smoke tests for the Solana stream settler engine.
 *
 * The suite exercises three flows against a mock RPC endpoint:
 *   1. Operation processing - an unverified operation is queued as `PENDING`
 *      and assigned a generated `op_` identifier.
 *   2. x402 receipt generation & verification - a payment requirement is turned
 *      into a receipt bound to the configured payer account and validated
 *      against the original requirement.
 *   3. Verified operation processing - supplying a valid receipt promotes the
 *      operation to `VERIFIED` and is reflected in the aggregate stats.
 *
 * Run with: `ts-node test/engine.test.ts` (or via the project test script).
 */
import assert from "assert";
import { SolanaStreamSettler } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

function runTests() {
  console.log("Running test suite for solana-stream-settler...");

  // Shared engine configuration used by every test case below.
  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new SolanaStreamSettler(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // An operation submitted without a receipt should be queued as PENDING and
  // receive a generated identifier prefixed with "op_".
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  assert.strictEqual(op.status, "PENDING");
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // Build a payment requirement and confirm the generated receipt is bound to
  // the configured payer and passes verification against that requirement.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  assert.strictEqual(receipt.payer, config.accountAddress);
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Test 3: Verified operation processing
  // Re-submitting an operation with a valid receipt should mark it VERIFIED.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  // Aggregate stats should account for both operations, with exactly one
  // verified.
  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All solana-stream-settler test assertions passed successfully!");
}

runTests();
