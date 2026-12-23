# Cifra: secure, fault-tolerant AI agent orchestration

**Final thesis project, Computer Engineering, University of Buenos Aires (FIUBA). Approved December 2026.**

Built together with [Santiago Jordá](https://github.com/santiagojorda), [Tania Friedenberger](https://github.com/TaniaFrieden) and [Rodrigo Rotondo](https://github.com/rodrigorotondo), with Leandro Ferrigno as our advisor.

Cifra is a platform for building and running AI agent workflows. Users design flows visually, connecting nodes such as Gmail, Google Sheets, Drive, S3, PostgreSQL, HTTP calls, OCR, and local LLMs. Cifra runs those flows on a distributed, fault-tolerant backend, where every step is cryptographically signed and audited.

**[▶ View the thesis defense deck](https://geroopaulozzi.github.io/cifra/)**: the presentation we gave at the defense, translated into English. It covers the need, three demo use cases, the architecture, security, testing and what we learned. Use ← → to move through it.

[![Defense deck cover](images/cifra-deck-cover.png)](https://geroopaulozzi.github.io/cifra/)

The source code is private, because it belongs to the whole team. This repository presents the project and my part in it.

![Flow builder](docs/assets/demos/ejemplo-2.png)
*Flow builder, with example 2 from the demo: the complaints are read from a database and a local LLM decides which branch runs, from a natural-language criterion.*

## Highlights

- **Microservices in Python (FastAPI)** with hexagonal architecture: gateway, user service, flow registry, node registry, executor, auditor, guard, and one worker per node type.
- **Asynchronous messaging with RabbitMQ**: retries, wait queues, dead-letter queues, and idempotent consumers. It is tested by killing executors mid-run (`kill -9`) across 300 replayed requests.
- **Security by design**:
    - Ed25519-signed messages between services over mTLS.
    - A hash-chained, append-only audit log that can be verified per execution.
    - Role-based access control (RBAC).
    - Credentials encrypted with Cloud KMS.
    - Guardrails against prompt injection and toxic content.
- **AI integration**: local LLMs through Ollama (with remote GPU inference), LLM-driven conditional branching, and retrieval with semantic search (pgvector / RAG).
- **Infrastructure**: Docker, Kubernetes (k3s locally, GKE on Google Cloud), PostgreSQL, CI with coverage enforcement.

## My contributions

- **Conditional branching in the execution engine**: an LLM classifier picks the next branch from a natural-language criterion. Branch routes are persisted, and every decision is recorded in the audit chain.
- **Per-user connections to external services**: Gmail, Google Drive and Sheets, S3/GCS (S3-compatible endpoints), and PostgreSQL.
    - Credentials are encrypted with Cloud KMS.
    - External hosts are validated against SSRF.
    - Global service credentials were removed in favor of per-user connections.
- **Retrieval node**: PostgreSQL queries with filters, embedding-based semantic search (pgvector), and on-demand table vectorization.
- **Remote GPU inference**: Ollama on a GPU pod behind nginx with mutual TLS. I also benchmarked models to choose the production one and parallelized per-file inference.
- **Quality**: test coverage across services, refactors to remove duplication into shared modules, and functional specs written before each feature.

## Team

Built by a team of four: [Santiago Jordá](https://github.com/santiagojorda), [Tania Friedenberger](https://github.com/TaniaFrieden), [Rodrigo Rotondo](https://github.com/rodrigorotondo), and [Gerónimo Paulozzi](https://github.com/Geroopaulozzi).

The original deck, in Spanish, is at [cifr4.com](https://cifr4.com). The English version linked above is a translation of it.

> The screenshots show the real frontend with example data.
