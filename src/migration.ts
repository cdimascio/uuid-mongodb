import { Binary, UUID } from 'mongodb';
import {
  binaryBytes,
  from,
  fromBase64,
  isBinary,
  tryParse,
  UUIDError,
} from './core.js';

export type Representation =
  | 'standard'
  | 'javaLegacy'
  | 'csharpLegacy'
  | 'pythonLegacy'
  | 'base64';

export function inspect(value: unknown) {
  if (isBinary(value)) {
    const kind =
      value.length() !== 16 || value.buffer.length < 16
        ? 'invalid'
        : value.sub_type === Binary.SUBTYPE_UUID
          ? 'standard'
          : value.sub_type === Binary.SUBTYPE_UUID_OLD
            ? 'legacy'
            : 'invalid';
    return { kind, subtype: value.sub_type, length: value.length() } as const;
  }
  if (tryParse(value))
    return { kind: typeof value === 'string' ? 'string' : 'bytes' } as const;
  if (typeof value === 'string' && /^[A-Za-z0-9+/]{21}[AQgw]==$/.test(value))
    return { kind: 'base64' } as const;
  return { kind: 'invalid' } as const;
}

/** Decode a known representation to standard BSON subtype 4. Never guess legacy byte order. */
export function convert(
  value: unknown,
  options: { from: Representation; to?: 'standard' }
): UUID {
  if (options.to !== undefined && options.to !== 'standard')
    throw new UUIDError('INVALID_REPRESENTATION', 'Target must be standard.');
  if (options.from === 'standard') {
    const id = tryParse(value);
    if (!id) throw new UUIDError();
    return id;
  }
  if (options.from === 'base64' && typeof value === 'string')
    return fromBase64(value);
  if (!isBinary(value)) throw new UUIDError();
  const bytes = binaryBytes(value, Binary.SUBTYPE_UUID_OLD);
  switch (options.from) {
    case 'javaLegacy':
      bytes.subarray(0, 8).reverse();
      bytes.subarray(8).reverse();
      break;
    case 'csharpLegacy':
      bytes.subarray(0, 4).reverse();
      bytes.subarray(4, 6).reverse();
      bytes.subarray(6, 8).reverse();
      break;
    case 'pythonLegacy':
      break;
    default:
      throw new UUIDError(
        'INVALID_REPRESENTATION',
        'Specify the legacy UUID representation.'
      );
  }
  return from(bytes);
}
