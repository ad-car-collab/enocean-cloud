# AI_USAGE.md

## AI Tool Usage Disclosure

AI tools were used selectively in this assessment to accelerate boilerplate generation for the API endpoints and MongoDB aggregation patterns. **Task 1 (Buffer Service concurrency fix) was manually engineered and implemented without AI assistance** to ensure precise control over the event loop and data integrity.

---

## Tools Used

- Tool name: Cursor / Claude-3.5-Sonnet
- Version / model (if known): Claude-3.5-Sonnet
- How frequently used: Occasional (Task 2 & 3 scaffolding only)

- Tool name: ChatGPT
- Version / model (if known): GPT-4o
- How frequently used: Rare (Edge-case brainstorming)

---

## What AI Was Used For

Describe what the AI helped with:

- **Code generation:** Drafted initial NestJS Controller and Service structures for Task 2 and Task 3.
- **Test scaffolding:** Generated the initial Jest mock structure for the DevicesService unit test.
- **Refactoring:** Suggested the initial MongoDB `$group` aggregation pipeline for time-bucketing in Task 3.
- **Documentation:** Assisted in formatting the summary of changes for the AI_CODE_SUMMARY.md based on manual technical input.

---

## Verification Process

Explain how you verified AI-generated output:

- **Manual Reasoning (Task 1):** Designed and implemented an **Atomic Swap** and **Per-Device Async Mutex** pattern. Verified zero event loss during high-concurrency flushes.
- **Tests written:** Implemented `apps/api/src/__tests__/aggregate.integration.test.ts` to verify bucketing math and non-numeric value filtering against a real MongoDB instance.
- **Unit Testing:** Ran `yarn jest apps/api/src/devices/devices.service.spec.ts` to confirm happy-path API logic.
- **Boundary Testing:** Manually verified API responses via `curl` to ensure `limit > 200` and `from > to` are correctly rejected with 400 errors.
- **Resource Audit:** Verified via logs that the Mongo connection is established on startup and correctly closed on shutdown.

---

## Corrections Made to AI Output

If AI produced incorrect or unsafe suggestions:

- **Connection Leak:** AI suggested a loose factory for MongoDB in `ApiModule`. I rejected this and implemented a dedicated `MongoService` with `OnModuleDestroy` hooks to ensure `client.close()` is called.
- **Timestamp Edge Case:** AI-generated parsing logic ignored `timestamp 0` and empty strings. I manually implemented `parseNum` and strict `undefined` checks to handle these correctly.
- **Type Safety:** Replaced AI-suggested `any` types in MongoDB queries with strict `Filter<DeviceHistoryDoc>` and a custom `AggregateBucket` interface.
- **Consistency:** Renamed AI-suggested test files to follow the repository's `*.integration.test.ts` convention to ensure they are picked up by the `yarn test:integration` command.
