# AI Code Summary

<!-- 
This file tracks all AI-generated or AI-assisted code in this project.
Fill in entries as you use AI tools during development.

Format per entry:
## [Date] - [Feature/Fix Description]
- **Tool used:** (e.g., GitHub Copilot, ChatGPT-4, Claude)
- **What was generated:** (brief description)
- **Modifications made:** (what you changed from the AI output)
- **Files affected:** (list of files)
-->

## 2026-02-25 - Device History API (Task 2)
- **Tool used:** Cursor / Claude-3.5-Sonnet
- **What was generated:** Initial NestJS structure for the history endpoint and MongoDB query boilerplate.
- **Modifications made:** 
    - **Architecture:** Decoupled `MongoService` into a standalone file with `OnModuleDestroy` to prevent connection leaks.
    - **Validation:** Implemented `parseNum` helper to strictly validate numeric inputs and handle the `timestamp 0` edge case.
    - **Optimization:** Utilized `Promise.all` for parallel count/find operations.
    - **Testing:** Added `@nestjs/testing` and implemented a happy-path unit test for `DevicesService` using Jest mocks.
- **Files affected:** 
    - apps/api/src/api.module.ts
    - apps/api/src/mongo.service.ts
    - apps/api/src/devices/devices.service.ts
    - apps/api/src/devices/devices.controller.ts
    - apps/api/src/devices/devices.service.spec.ts
    - AI_CODE_SUMMARY.md

## 2026-02-25 - Sensor Aggregation (Task 3)
- **Tool used:** Cursor / Claude-3.5-Sonnet
- **What was generated:** Basic MongoDB `$group` pipeline structure.
- **Modifications made:** 
    - **Data Integrity:** Added `$match` stage with `$type: 'number'` to prevent non-numeric values from polluting averages (Senior oversight).
    - **Type Safety:** Defined `AggregateBucket` interface and typed the `aggregate<T>` call.
    - **Testing:** Implemented a full integration test against real MongoDB to verify bucketing math and filter logic.
- **Files affected:** 
    - apps/api/src/devices/devices.service.ts
    - apps/api/src/devices/devices.controller.ts
    - apps/api/src/__tests__/aggregate.integration.test.ts
    - AI_CODE_SUMMARY.md