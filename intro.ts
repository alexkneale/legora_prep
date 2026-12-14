/**
 * ============================================================================
 * COMPREHENSIVE TYPESCRIPT REFRESHER FOR PYTHON / C# / C++ ENGINEERS
 * Copy-paste directly into `refresher.ts` (compiles cleanly under strict mode)
 * ============================================================================
 */

export {}; // Makes this file an ES module so top-level declarations don't clash globally

// ============================================================================
// 1. PRIMITIVES, SPECIAL TYPES & TRUTHY/FALSY TRAPS
// ============================================================================
{
  // Core primitives (always lowercase! Never use `String`, `Number`, `Boolean`)
  const docId: string = "doc_123";
  const tokenCount: number = 4096; // All numbers are 64-bit floats (IEEE 754) - watch float precision!
  const largeInt: bigint = 9007199254740993n; // For > 2^53 - 1
  const isIndexed: boolean = true;

  // Python `None` splits into TWO concepts in JS/TS:
  // - `undefined`: uninitialized / missing property / omitted optional arg
  // - `null`: explicit absence of a value (e.g., DB nullable column or JSON null)
  let missingValue: undefined = undefined;
  let emptyDbField: null = null;

  // THE BIG THREE SPECIAL TYPES: `any` vs `unknown` vs `never`
  // 1. `any`: Disables type checking completely. RED FLAG in a PR review!
  let unsafePayload: any = JSON.parse('{"score": 0.95}');
  // unsafePayload.nonExistentMethod(); // Compiles fine, crashes at runtime!

  // 2. `unknown`: Type-safe counterpart to `any`. Must narrow before using!
  let rawApiInput: unknown = JSON.parse('{"score": 0.95}');
  if (typeof rawApiInput === "object" && rawApiInput !== null && "score" in rawApiInput) {
    // Now TS knows `rawApiInput` is an object containing a `score` key
    console.log((rawApiInput as { score: unknown }).score);
  }

  // 3. `never`: Represents values that NEVER occur (functions that always throw, or impossible union branches)
  function throwFatal(msg: string): never {
    throw new Error(msg);
  }

  // CRITICAL PR REVIEW TRAP: `||` vs `??` (Nullish Coalescing) & Optional Chaining `?.`
  // In JS, `0`, `""`, and `false` are FALSY!
  const temperatureInput = 0; // Valid LLM temperature!
  const badTemp = temperatureInput || 0.7; // BUG! Evaluates to 0.7 because 0 is falsy!
  const goodTemp = temperatureInput ?? 0.7; // CORRECT! Evaluates to 0 (`??` only falls back on `null` or `undefined`)

  // Optional chaining (`?.`) short-circuits to `undefined` instead of throwing TypeError
  const meta: { author?: { name?: string } } = {};
  const authorName = meta.author?.name ?? "Anonymous";

  // CRITICAL PR REVIEW TRAP: Always use `===` and `!==`, NEVER `==` or `!=`
  // `0 == ""` is true in JS; `null == undefined` is true (the ONLY occasional idiom: `x == null` checks null OR undefined).
  console.log(docId, tokenCount, largeInt, isIndexed, missingValue, emptyDbField, badTemp, goodTemp, authorName, throwFatal);
}

// ============================================================================
// 2. STRUCTURAL TYPING, INTERFACES VS TYPES, & IMMUTABILITY
// ============================================================================
{
  // TypeScript is STRUCTURALLY typed ("duck typing" at compile time, like Python Protocols),
  // NOT nominally typed like C#/C++. If two types have the same shape, they are compatible!

  // `interface`: Great for object shapes and OOP class contracts; supports declaration merging
  interface DocumentChunk {
    readonly id: string; // Compile-time immutability (cannot reassign `chunk.id = ...`)
    text: string;
    pageNumber: number;
    embedding?: readonly number[]; // Optional property (`number[] | undefined`)
  }

  // Extending interfaces
  interface CitedChunk extends DocumentChunk {
    matterId: string;
    confidence: number;
  }

  // `type` alias: Can represent ANYTHING (primitives, unions, tuples, intersections, mapped types)
  type MatterId = string;
  type Coordinates = [page: number, startOffset: number, endOffset: number]; // Labeled Tuple

  // Intersection (`&`) combines shapes (similar to `extends`)
  type Audited<T> = T & {
    createdAt: Date;
    createdBy: string;
  };

  const sampleChunk: Audited<CitedChunk> = {
    id: "chk_1",
    text: "Indemnification clause...",
    pageNumber: 4,
    matterId: "mat_99",
    confidence: 0.98,
    createdAt: new Date(),
    createdBy: "usr_42",
  };

  // `as const` (Const Assertions): Freezes literals deeply at compile time
  const ROLES = ["admin", "partner", "associate", "viewer"] as const;
  type Role = (typeof ROLES)[number]; // Extracts union: "admin" | "partner" | "associate" | "viewer"

  // PR REVIEW TRAP: Structural excess properties & leaking sensitive fields!
  // Passing a variable with extra fields to a function expecting fewer fields is ALLOWED in TS!
  interface PublicUser {
    id: string;
    name: string;
  }
  const dbUser = { id: "1", name: "Alice", passwordHash: "secret_hash", apiKey: "sk-123" };
  const leakRisk: PublicUser = dbUser; // VALID TS! At runtime, `leakRisk` STILL has `passwordHash` if serialized with `JSON.stringify(leakRisk)`!
  console.log(sampleChunk, leakRisk, null as unknown as Role, null as unknown as MatterId, null as unknown as Coordinates);
}


// ============================================================================
// 3. DISCRIMINATED UNIONS, NARROWING & TYPE GUARDS (IDIOMS YOU MUST KNOW)
// ============================================================================
{
  // Tagged / Discriminated Unions are the #1 way to model state, API responses, and Agent events in TS.
  type ExtractionJob =
    | { status: "queued"; queuedAt: number }
    | { status: "processing"; workerId: string; progressPct: number }
    | { status: "completed"; chunks: string[]; durationMs: number }
    | { status: "failed"; errorCode: "TIMEOUT" | "OCR_ERROR" | "RATE_LIMIT"; retryable: boolean };

  // Exhaustive switch pattern: If someone adds a new status later and forgets to handle it,
  // TS throws a COMPILE ERROR on `const _exhaustive: never = job`!
  function formatJobStatus(job: ExtractionJob): string {
    switch (job.status) {
      case "queued":
        return `Queued at ${job.queuedAt}`;
      case "processing":
        return `Worker ${job.workerId}: ${job.progressPct}%`;
      case "completed":
        return `Extracted ${job.chunks.length} chunks in ${job.durationMs}ms`;
      case "failed":
        return `Failed (${job.errorCode}) - Retryable: ${job.retryable}`;
      default: {
        const _exhaustive: never = job;
        return _exhaustive;
      }
    }
  }

  // Custom Type Predicates (`val is SomeType`): Used for runtime validation & array filtering
  interface ValidCitation {
    docId: string;
    quote: string;
  }

  function isValidCitation(val: unknown): val is ValidCitation {
    return (
      typeof val === "object" &&
      val !== null &&
      "docId" in val &&
      typeof (val as Record<string, unknown>).docId === "string" &&
      "quote" in val &&
      typeof (val as Record<string, unknown>).quote === "string"
    );
  }

  // Filtering `null | undefined` cleanly with type predicates:
  const rawResults: (string | null | undefined)[] = ["clause A", null, "clause B", undefined];
  const cleanResults: string[] = rawResults.filter((x): x is string => x != null);

  console.log(formatJobStatus({ status: "queued", queuedAt: Date.now() }), isValidCitation({}), cleanResults);
}

// ============================================================================
// 4. FUNCTIONS, OVERLOADS, GENERICS & BUILT-IN UTILITY TYPES
// ============================================================================
{
  // Function type expressions & optional/default parameters
  type ScorerFn = (query: string, doc: string, weight?: number) => number;

  const lexicalScore: ScorerFn = (query, doc, weight = 1.0) => {
    return doc.includes(query) ? 1.0 * weight : 0.0;
  };

  // Generics with constraints (`extends` works like C# `where T : ...` or Python TypeVar bound)
  function groupBy<T, K extends string | number>(items: readonly T[], keySelector: (item: T) => K): Record<K, T[]> {
    const result = {} as Record<K, T[]>;
    for (const item of items) {
      const key = keySelector(item);
      // Watch out for prototype keys if K is arbitrary string; Map<K, T[]> is even safer!
      if (!Object.hasOwn(result, key)) {
        result[key] = [];
      }
      result[key].push(item);
    }
    return result;
  }

  // `keyof` constraint: Ensures `key` is an actual property of `T`
  function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
    return items.map((item) => item[key]);
  }

  // ESSENTIAL BUILT-IN UTILITY TYPES:
  interface Contract {
    id: string;
    title: string;
    tenantId: string;
    bodyText: string;
    reviewedBy?: string;
  }

  type ContractPatch = Partial<Omit<Contract, "id" | "tenantId">>; // All fields optional, forbids patching id/tenantId
  type StrictContract = Required<Contract>; // Makes `reviewedBy` required
  type FrozenContract = Readonly<Contract>; // Makes all top-level properties `readonly` (shallow!)
  type ContractSummary = Pick<Contract, "id" | "title">; // Keep only specific keys
  type LookupMap = Record<string, ContractSummary>; // Dictionary type `{ [key: string]: ContractSummary }`

  // Extracting types from existing functions (super useful when working with 3rd-party SDKs)
  async function fetchModelResponse(prompt: string) {
    return { answer: `Echo: ${prompt}`, tokensUsed: 42 };
  }
  type ModelResponse = Awaited<ReturnType<typeof fetchModelResponse>>; // `{ answer: string; tokensUsed: number }`
  type FetchParams = Parameters<typeof fetchModelResponse>; // `[prompt: string]`

  console.log(
    lexicalScore("law", "law firm"),
    groupBy([{ type: "nda" }], (x) => x.type),
    pluck([{ id: 1 }], "id"),
    null as unknown as [ContractPatch, StrictContract, FrozenContract, LookupMap, ModelResponse, FetchParams]
  );
}

// ============================================================================
// 5. DATA STRUCTURES & PYTHON -> TS TRANSLATION CHEAT SHEET
// ============================================================================
{
  const nums = [10, 2, 30, 4];

  // PR REVIEW TRAP #1: `.sort()` MUTATES IN PLACE AND SORTS LEXICOGRAPHICALLY BY DEFAULT!
  // `[10, 2, 30, 4].sort()` -> `[10, 2, 30, 4]` (treated as strings!)
  // Modern non-mutating sort (ES2023+) or copy-first `[...nums].sort((a, b) => a - b)`:
  const sortedAsc = [...nums].sort((a, b) => a - b); // [2, 4, 10, 30]

  // Python comprehensions -> TS `.map()`, `.filter()`, `.flatMap()`, `.reduce()`
  // `[x * 2 for x in nums if x > 5]`
  const doubledOverFive = nums.filter((x) => x > 5).map((x) => x * 2);

  // `any(x > 20 for x in nums)` -> `nums.some(x => x > 20)`
  // `all(x > 0 for x in nums)`  -> `nums.every(x => x > 0)`
  const hasLarge = nums.some((x) => x > 20);
  const allPositive = nums.every((x) => x > 0);

  // `Map<K, V>` and `Set<T>` vs Plain Objects `{}`
  // Prefer `Map` over `{}` for dynamic keys: O(1) `.size`, preserves insertion order, immune to `__proto__` pollution, allows non-string keys.
  const docCache = new Map<string, { content: string; expiresAt: number }>();
  docCache.set("doc_1", { content: "Clause 1...", expiresAt: Date.now() + 60_000 });
  const hit = docCache.get("doc_1"); // `{ content: string; expiresAt: number } | undefined`

  const seenIds = new Set<string>(["doc_1", "doc_2"]);
  seenIds.add("doc_3");
  const isDuplicate = seenIds.has("doc_1"); // O(1) lookup (NEVER use `array.includes()` inside a loop -> O(N^2)!)

  // Object iteration
  const scores: Record<string, number> = { a: 0.9, b: 0.4 };
  for (const [key, val] of Object.entries(scores)) {
    // Note: `Object.entries` types `key` as `string`
    console.log(key, val);
  }

  // Destructuring & Shallow Copy (Spread `...`)
  const original = { id: "1", nested: { count: 0 } };
  const shallowCopy = { ...original, id: "2" }; // WARNING: `shallowCopy.nested` still points to `original.nested`!
  const deepCopy = structuredClone(original); // Native deep clone in Node 18+ / modern browsers!

  console.log(sortedAsc, doubledOverFive, hasLarge, allPositive, hit, isDuplicate, shallowCopy, deepCopy);
}

// ============================================================================
// 6. ASYNC / AWAIT, PROMISES, CONCURRENCY & EVENT LOOP PITFALLS (HIGHEST YIELD!)
// ============================================================================
{
  // Node.js runs a SINGLE-THREADED Event Loop:
  // - I/O (HTTP calls to OpenAI/DB/Redis) is non-blocking when awaited properly.
  // - Heavy CPU work (parsing a 200MB JSON/PDF synchronously or catastrophic regex) BLOCKS ALL USERS!

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  async function callLlmApi(chunk: string, signal?: AbortSignal): Promise<string> {
    await sleep(50);
    if (signal?.aborted) throw new Error("Aborted");
    if (chunk === "BAD_INPUT") throw new Error("Model refused input");
    return `Summary of ${chunk}`;
  }

  // TRAP 1: Sequential `await` inside a `for` loop (Slow! Latency = N * T)
  async function processSequential(chunks: string[]): Promise<string[]> {
    const out: string[] = [];
    for (const chunk of chunks) {
      out.push(await callLlmApi(chunk)); // Waits for each one before starting the next
    }
    return out;
  }

  // TRAP 2: `array.forEach(async ...)` DOES NOT AWAIT! Promises fire-and-forget, rejections go unhandled!
  // NEVER use `async` callbacks inside `.forEach()`. Use `for...of` (sequential) or `Promise.all(arr.map(...))` (parallel).

  // TRAP 3: Unbounded `Promise.all` (Fast, BUT has two production risks in PRs!)
  // Risk A: If chunk #2 rejects, `Promise.all` rejects immediately, losing results of chunks #1, #3..#N (partial failure loss).
  // Risk B: If `chunks.length === 10_000`, firing 10,000 concurrent requests instantly triggers HTTP 429 Rate Limits / OOM!
  async function processBatchAllSettled(chunks: string[]) {
    const settled = await Promise.allSettled(chunks.map((c) => callLlmApi(c)));
    const successes: string[] = [];
    const failures: { index: number; reason: string }[] = [];

    settled.forEach((res, idx) => {
      if (res.status === "fulfilled") {
        successes.push(res.value);
      } else {
        failures.push({
          index: idx,
          reason: res.reason instanceof Error ? res.reason.message : String(res.reason),
        });
      }
    });
    return { successes, failures };
  }

  // PRODUCTION PATTERN: Bounded Concurrency Worker Pool (No external library needed!)
  async function mapWithConcurrency<T, R>(
    items: readonly T[],
    concurrency: number,
    worker: (item: T, index: number) => Promise<R>
  ): Promise<R[]> {
    if (concurrency < 1) throw new Error("Concurrency must be >= 1");
    const results = new Array<R>(items.length);
    let nextIndex = 0;

    async function runWorker(): Promise<void> {
      while (nextIndex < items.length) {
        // Safe in JS because index read + increment is synchronous (no thread preemption before `await`)!
        const currentIndex = nextIndex++;
        results[currentIndex] = await worker(items[currentIndex], currentIndex);
      }
    }

    const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker());
    await Promise.all(workers);
    return results;
  }

  // PRODUCTION PATTERN: Timeouts & Cancellation via `AbortController`
  async function fetchWithTimeout(url: string, timeoutMs: number): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      return (await res.json()) as unknown; // Note: `res.json()` returns `any` in standard lib—cast to `unknown` and validate!
    } finally {
      clearTimeout(timer); // Always clear timer so Node event loop doesn't hang or leak timers!
    }
  }

  console.log(processSequential, processBatchAllSettled, mapWithConcurrency, fetchWithTimeout);
}

// ============================================================================
// 7. ERROR HANDLING, CUSTOM ERRORS & TYPE-SAFE RESULT PATTERNS
// ============================================================================
{
  // CRITICAL TRAP: In JS/TS, ANYTHING can be thrown (`throw "oops"`, `throw null`, `throw 404`).
  // Therefore, in `catch (err)`, `err` is typed as `unknown` (under strict mode), NOT `Error`!

  class AppError extends Error {
    constructor(
      message: string,
      public readonly code: "UNAUTHORIZED" | "NOT_FOUND" | "VALIDATION_ERROR" | "UPSTREAM_LLM_ERROR",
      public readonly statusCode: number,
      options?: { cause?: unknown }
    ) {
      super(message, options); // Preserves error cause chain (`err.cause` in ES2022+)
      this.name = "AppError";
    }
  }

  function getErrorMessage(err: unknown): string {
    if (err instanceof Error) return err.message;
    return String(err);
  }

  // Alternative Functional Result Pattern (avoids hidden exceptions in business logic)
  type Result<T, E = AppError> = { ok: true; value: T } | { ok: false; error: E };

  function parseJsonSafe(raw: string): Result<unknown, string> {
    try {
      return { ok: true, value: JSON.parse(raw) as unknown };
    } catch (err: unknown) {
      return { ok: false, error: getErrorMessage(err) };
    }
  }

  console.log(AppError, parseJsonSafe('{"valid": true}'));
}

// ============================================================================
// 8. COMPILE-TIME TYPES ERASE AT RUNTIME! (CRITICAL FOR LLM / API BOUNDARIES)
// ============================================================================
{
  // THE BIGGEST TYPESCRIPT ILLUSION:
  // `const data = JSON.parse(llmOutput) as CitationResponse;`
  // DOES ZERO VALIDATION AT RUNTIME! All TS interfaces/types vanish when compiled to JS.
  // If an LLM hallucinates `{ "citations": "none" }` instead of an array, `data.citations.map(...)` crashes production!

  // In production TypeScript (and at companies like Legora), external inputs (HTTP req.body, LLM JSON outputs,
  // env vars, DB JSON columns) MUST be validated at runtime—typically with `zod` (e.g., `Schema.safeParse(raw)`)
  // or explicit runtime type-guard functions before trusting the TypeScript type.

  interface LlmExtractionOutput {
    governingLaw: string;
    effectiveDate: string | null;
    riskScore: number; // 0 to 1
  }

  function validateExtractionOutput(raw: unknown): LlmExtractionOutput {
    if (typeof raw !== "object" || raw === null) {
      throw new Error("Expected object from LLM output");
    }
    const obj = raw as Record<string, unknown>;
    if (typeof obj.governingLaw !== "string" || obj.governingLaw.trim() === "") {
      throw new Error("Invalid or missing governingLaw");
    }
    if (obj.effectiveDate !== null && typeof obj.effectiveDate !== "string") {
      throw new Error("effectiveDate must be string or null");
    }
    if (typeof obj.riskScore !== "number" || Number.isNaN(obj.riskScore) || obj.riskScore < 0 || obj.riskScore > 1) {
      throw new Error("riskScore must be a number between 0 and 1");
    }
    return {
      governingLaw: obj.governingLaw,
      effectiveDate: obj.effectiveDate,
      riskScore: obj.riskScore,
    };
  }

  console.log(validateExtractionOutput({ governingLaw: "England and Wales", effectiveDate: null, riskScore: 0.2 }));
}

// ============================================================================
// 9. CLASSES, ACCESS MODIFIERS & THE `this` BINDING GOTCHA
// ============================================================================
{
  interface EmbeddingsClient {
    embed(texts: string[]): Promise<number[][]>;
  }

  class DocumentIndexer {
    // Parameter properties shorthand: declares & assigns `private readonly client` automatically
    constructor(private readonly client: EmbeddingsClient, private readonly batchSize = 32) {}

    async indexBatch(docs: string[]): Promise<number[][]> {
      return this.client.embed(docs.slice(0, this.batchSize));
    }

    // GOTCHA: Passing `indexer.indexBatch` as a callback (`arr.map(indexer.indexBatch)`) LOSES `this` (`this === undefined`)!
    // Fix: Either wrap `arr.map(d => indexer.indexBatch(d))` OR define arrow method `indexArrow = async () => { ... }`.
  }

  console.log(DocumentIndexer);
}