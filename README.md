# solana-stream-settler

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> High-Frequency Solana Micro-Payment Streaming & Program Anchor Client

---

## 🌟 Overview

**`solana-stream-settler`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ SolanaStreamSettler Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ SolanaStreamSettler Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/mushypineap/solana-stream-settler.git
cd solana-stream-settler

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { SolanaStreamSettler, X402PaymentHandler } from "@mushypineap/solana-stream-settler";

// 1. Configure the Agent
// - agentId: unique identifier for this agent instance (used in receipts/digests)
// - accountAddress: Kite Chain address that signs and settles x402 receipts
// - rpcEndpoint: Kite Chain RPC used for verification and state anchoring
// - settlementThreshold: minimum cumulative amount (in base units, bigint) before settling
// - timeoutMs: per-request timeout for RPC/settlement operations
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
} satisfies ConstructorParameters<typeof SolanaStreamSettler>[0];

// 2. Initialize the Engine
// Requires the AGENT_PRIVATE_KEY environment variable to be set.
// initialize() performs one-time setup (key loading, state hydration) and must be
// called before processOperation().
const engine = new SolanaStreamSettler(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
// processOperation() returns a result object containing `payloadDigest`, a
// tamper-resistant digest of the executed operation's payload.
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

### 📚 API Notes

* **`new SolanaStreamSettler(config, privateKey)`** — Constructs the engine. `config` must satisfy `ConstructorParameters<typeof SolanaStreamSettler>[0]`; `privateKey` is the agent's signing key (read from `AGENT_PRIVATE_KEY`).
* **`engine.initialize()`** — One-time setup. Call once before any `processOperation()` invocation.
* **`engine.processOperation(operation)`** — Executes an operation and returns a result whose `payloadDigest` can be used to verify integrity downstream.
* **x402 handshake** — On an unpaid request the gateway responds with `HTTP 402` and a `WWW-Authenticate: x402 ...` challenge; the client signs a receipt and retries with `X-Payment-Receipt: <signature>`.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

The suite covers core state transitions and the x402 payment handshake with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
