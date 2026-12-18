import { Binary, UUID } from 'mongodb';
import * as ids from 'uuid';

export type UUIDInput = string | Binary | Uint8Array;
export type UUIDFormat = 'D' | 'N' | 'B' | 'P';
export class UUIDError extends TypeError {
  constructor(
    public readonly code:
      | 'INVALID_UUID'
      | 'INVALID_FORMAT'
      | 'INVALID_TIMESTAMP'
      | 'INVALID_REPRESENTATION' = 'INVALID_UUID',
    message = 'Invalid UUID.'
  ) {
    super(message);
    this.name = 'UUIDError';
  }
}

export const v1 = () => new UUID(ids.v1(undefined, Buffer.alloc(16)));
export const v4 = () => new UUID();
export const v5 = (name: string | Uint8Array, namespace: UUIDInput) => {
  if (
    typeof name === 'string'
      ? !name.isWellFormed()
      : !(name instanceof Uint8Array)
  )
    throw new UUIDError(
      'INVALID_UUID',
      'Expected a well-formed string or bytes for the UUIDv5 name.'
    );
  return new UUID(ids.v5(name, toBytes(namespace), Buffer.alloc(16)));
};
export const v7 = () => new UUID(ids.v7(undefined, Buffer.alloc(16)));

const dashed = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const compact = /^[\da-f]{32}$/i;

// The driver can return Binary instances from another copy of BSON.
export function isBinary(value: unknown): value is Binary {
  return (
    value instanceof Binary ||
    (value !== null &&
      typeof value === 'object' &&
      '_bsontype' in value &&
      value._bsontype === 'Binary' &&
      'buffer' in value &&
      value.buffer instanceof Uint8Array &&
      'length' in value &&
      typeof value.length === 'function')
  );
}

export function binaryBytes(value: Binary, subtype: number): Buffer {
  if (
    value.sub_type !== subtype ||
    value.length() !== 16 ||
    value.buffer.length < 16
  )
    throw new UUIDError();
  return Buffer.from(value.buffer.subarray(0, 16));
}

function parse(input: unknown): UUID {
  if (typeof input === 'string') {
    if (compact.test(input)) return new UUID(input);
    const text =
      (input.startsWith('{') && input.endsWith('}')) ||
      (input.startsWith('(') && input.endsWith(')'))
        ? input.slice(1, -1)
        : input;
    if (dashed.test(text)) return new UUID(text);
  } else if (isBinary(input)) {
    return new UUID(binaryBytes(input, Binary.SUBTYPE_UUID));
  } else if (input instanceof Uint8Array && input.length === 16) {
    return new UUID(Buffer.from(input));
  }
  throw new UUIDError();
}

export function from(input: UUIDInput): UUID {
  return parse(input);
}

export function tryParse(input: unknown): UUID | null {
  try {
    return parse(input);
  } catch (error) {
    if (error instanceof UUIDError) return null;
    throw error;
  }
}

export function isValid(
  input: unknown,
  options: { version?: number } = {}
): boolean {
  const id = tryParse(input);
  if (!id) return false;
  if (options.version === undefined) return true;
  const text = id.toHexString();
  return ids.validate(text) && ids.version(text) === options.version;
}

export function format(input: UUIDInput, style: UUIDFormat = 'D'): string {
  const id = from(input);
  switch (style) {
    case 'D':
      return id.toHexString();
    case 'N':
      return id.toHexString(false);
    case 'B':
      return '{' + id.toHexString() + '}';
    case 'P':
      return '(' + id.toHexString() + ')';
    default:
      throw new UUIDError('INVALID_FORMAT', 'Expected D, N, B or P.');
  }
}

export function toBytes(input: UUIDInput): Buffer {
  return Buffer.from(from(input).buffer);
}
export function toBase64(input: UUIDInput): string {
  return toBytes(input).toString('base64');
}
export function fromBase64(text: string): UUID {
  if (typeof text !== 'string' || text.length !== 24) throw new UUIDError();
  const bytes = Buffer.from(text, 'base64');
  if (bytes.toString('base64') !== text) throw new UUIDError();
  return from(bytes);
}

export function equals(a: UUIDInput, b: UUIDInput): boolean {
  return from(a).equals(from(b));
}
export function isNil(input: UUIDInput): boolean {
  return format(input) === ids.NIL;
}
export function version(input: UUIDInput): number {
  const text = format(input);
  if (!ids.validate(text)) throw new UUIDError();
  return ids.version(text);
}

export function timestamp(input: UUIDInput): Date {
  const bytes = toBytes(input);
  if (bytes[6] >> 4 !== 7 || (bytes[8] & 0xc0) !== 0x80)
    throw new UUIDError('INVALID_UUID', 'Expected a version 7 UUID.');
  return new Date(bytes.readUIntBE(0, 6));
}

/** Lowest RFC UUIDv7 in the given millisecond. Use $lt for an exclusive end. */
export function v7Min(date: Date | number): UUID {
  const ms = date instanceof Date ? date.getTime() : date;
  if (!Number.isSafeInteger(ms) || ms < 0 || ms >= 2 ** 48)
    throw new UUIDError(
      'INVALID_TIMESTAMP',
      'Expected an unsigned 48-bit millisecond timestamp.'
    );
  const bytes = Buffer.alloc(16);
  bytes.writeUIntBE(ms, 0, 6);
  bytes[6] = 0x70;
  bytes[8] = 0x80;
  return new UUID(bytes);
}

export const after = (cursor: UUIDInput) => ({ $gt: from(cursor) });
export const before = (cursor: UUIDInput) => ({ $lt: from(cursor) });
export const between = (start: UUIDInput, end: UUIDInput) => ({
  $gte: from(start),
  $lt: from(end),
});
