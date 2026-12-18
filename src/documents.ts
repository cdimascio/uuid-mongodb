import { Binary, type BSON, UUID } from 'mongodb';
import { from, isBinary, UUIDError } from './core.js';

export type StringifyUUIDs<T> = T extends UUID
  ? string
  : T extends Binary
    ? T | string
    : T extends Date | Uint8Array | RegExp | BSON.BSONValue
      ? T
      : T extends object
        ? { [K in keyof T]: StringifyUUIDs<T[K]> }
        : T;

function plain(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** Convert UUID values in plain documents and arrays. Keep other BSON values intact. */
export function stringifyIds<T>(value: T): StringifyUUIDs<T> {
  const seen = new WeakMap<object, unknown>();
  function visit(item: unknown): unknown {
    if (
      item instanceof UUID &&
      item.sub_type === Binary.SUBTYPE_UUID &&
      item.length() === 16 &&
      item.buffer.length === 16
    )
      return item.toHexString();
    if (isBinary(item))
      return item.sub_type === Binary.SUBTYPE_UUID
        ? from(item).toHexString()
        : item;
    if (!Array.isArray(item) && !plain(item)) return item;
    if (seen.has(item)) return seen.get(item);
    if (Array.isArray(item)) {
      const result: unknown[] = new Array(item.length);
      seen.set(item, result);
      item.forEach((entry, i) => {
        result[i] = visit(entry);
      });
      return result;
    }
    const result = { ...item };
    seen.set(item, result);
    for (const key of Object.keys(result)) result[key] = visit(result[key]);
    return result;
  }
  return visit(value) as StringifyUUIDs<T>;
}

type Children<
  Path extends string,
  Key extends string,
> = Path extends `${Key}.${infer Tail}` ? Tail : never;

type ParsePath<T, Path extends string> = string extends Path
  ? unknown
  : [Path] extends [never]
    ? T
    : T extends readonly unknown[]
      ? {
          [I in keyof T]: '*' extends Path
            ? UUID | Extract<T[I], null | undefined>
            : ParsePath<T[I], Children<Path, '*'>>;
        }
      : T extends object
        ? {
            [K in keyof T]: K extends `${string}.${string}`
              ? T[K]
              : K extends Path
                ? UUID | Extract<T[K], null | undefined>
                : ParsePath<T[K], Children<Path, K & string>>;
          }
        : T;

// Distribute a union-valued field into alternative results. Runtime arrays
// cannot tell us which fields were actually supplied.
export type ParseUUIDs<
  T,
  Paths extends readonly string[],
> = Paths extends readonly []
  ? T
  : Paths extends readonly [
        infer Key extends string,
        ...infer Rest extends string[],
      ]
    ? Key extends string
      ? ParseUUIDs<ParsePath<T, Key>, Rest>
      : never
    : unknown;

/** Only parse explicitly selected fields. A star matches array elements. */
export function parseIds<T, const Paths extends readonly string[]>(
  value: T,
  { paths }: { paths: Paths }
): ParseUUIDs<T, Paths> {
  function convert(item: unknown, path: string[], depth: number): unknown {
    if (item == null) return item;
    if (depth === path.length) {
      if (
        typeof item === 'string' ||
        isBinary(item) ||
        item instanceof Uint8Array
      )
        return from(item);
      throw new UUIDError();
    }
    const key = path[depth];
    if (key === '*') {
      if (!Array.isArray(item))
        throw new UUIDError('INVALID_UUID', 'Expected an array at wildcard.');
      return item.map((entry) => convert(entry, path, depth + 1));
    }
    if (!plain(item))
      throw new UUIDError(
        'INVALID_UUID',
        'Expected a plain document at path segment ' + key + '.'
      );
    if (!Object.hasOwn(item, key)) return item;
    return { ...item, [key]: convert(item[key], path, depth + 1) };
  }
  let result: unknown = value;
  for (const path of paths) result = convert(result, path.split('.'), 0);
  return result as ParseUUIDs<T, Paths>;
}
