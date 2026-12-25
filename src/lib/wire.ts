// The backend serializes enums as PascalCase member names (e.g. "PhysicalBook",
// "PaymentPending") while the storefront uses the snake_case wire values
// ("physical_book", "payment_pending"). These helpers translate at the API boundary
// so the rest of the app only ever sees the snake_case forms.

const ENUM_KEYS = new Set([
  "type", "availability", "status", "paymentStatus", "cancellationStatus", "returnStatus",
  "fulfilmentStatus", "kind"
]);

const toSnake = (value: string) =>
  value.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();

const toPascal = (value: string) =>
  value.split("_").map(part => (part ? part[0].toUpperCase() + part.slice(1) : part)).join("");

const isPascalEnum = (value: string) => /^[A-Z][a-zA-Z0-9]*$/.test(value);
const isSnakeEnum = (value: string) => /^[a-z][a-z0-9_]*$/.test(value);

function walk(value: unknown, convert: (v: string) => string, guard: (v: string) => boolean): unknown {
  if (Array.isArray(value)) return value.map(item => walk(item, convert, guard));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
      key,
      ENUM_KEYS.has(key) && typeof entry === "string" && guard(entry) ? convert(entry) : walk(entry, convert, guard)
    ]));
  }
  return value;
}

/** Deep-convert enum fields in an API response to the snake_case wire values. */
export function normalizeEnumsFromApi<T>(value: T): T {
  return walk(value, toSnake, isPascalEnum) as T;
}

/** Deep-convert enum fields in an outgoing request body to the backend's member names. */
export function serializeEnumsForApi<T>(value: T): T {
  return walk(value, toPascal, isSnakeEnum) as T;
}
