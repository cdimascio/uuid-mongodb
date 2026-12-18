import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { Binary, BSON, UUID, Decimal128, ObjectId } from 'mongodb';
import { uuid, UUIDError } from 'uuid-mongodb';
import { inspect, convert } from 'uuid-mongodb/migration';

const text = '393967e0-8de1-11e8-9eb6-529269fb1459';
const id = uuid.from(text);
const bytes = Buffer.from(text.replaceAll('-', ''), 'hex');
const binary = new Binary(bytes, 4);

test('CommonJS and ESM expose the same API', () => {
  const require = createRequire(import.meta.url);
  assert.equal(require('uuid-mongodb').uuid, uuid);
  assert.equal(require('uuid-mongodb/migration').convert, convert);
});

test('generates native BSON UUIDs including deterministic v5', () => {
  for (const version of [1, 4, 7]) {
    const value = uuid['v' + version]();
    assert(value instanceof UUID);
    assert.equal(value.sub_type, 4);
    assert.equal(uuid.version(value), version);
    assert(uuid.isValid(value, { version }));
    assert(!uuid.isValid(value, { version: 5 }));
  }
  assert.equal(
    uuid
      .v5('www.example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8')
      .toString(),
    '2ed6657d-e927-568b-95e1-2665a8aea6a2'
  );
  assert(uuid.isNil('0'.repeat(32)));
});

test('all formats round trip, including uppercase', () => {
  for (const [style, expected] of Object.entries({
    D: text,
    N: bytes.toString('hex'),
    B: '{' + text + '}',
    P: '(' + text + ')',
  })) {
    assert.equal(uuid.format(id, style), expected);
    assert(uuid.equals(expected.toUpperCase(), binary));
  }
  assert.throws(() => uuid.format(id, 'bad'), { code: 'INVALID_FORMAT' });
  assert.equal(id.toString('hex'), bytes.toString('hex'));
});

test('parsing never generates IDs or accepts bad sizes or subtypes', () => {
  assert.throws(() => uuid.from(), UUIDError);
  assert.equal(uuid.tryParse(), null);
  assert.equal(uuid.isValid(), false);
  for (const value of [
    '',
    null,
    1,
    {},
    'bad',
    ' ' + text,
    text + 'x',
    '{' + text + ')',
    Buffer.alloc(15),
    Buffer.alloc(17),
    new Binary(bytes, 0),
    new Binary(bytes, 3),
    new Binary(Buffer.alloc(36), 4),
  ]) {
    assert.throws(() => uuid.from(value), UUIDError);
    assert.equal(uuid.tryParse(value), null);
    assert.equal(uuid.isValid(value), false);
  }
  assert.equal(uuid.isValid('1'.repeat(32), { version: 1 }), false);
});

test('copies bytes, including views and allocated binary capacity', () => {
  const buffer = Buffer.alloc(32);
  bytes.copy(buffer, 8);
  const view = new Uint8Array(buffer.buffer, buffer.byteOffset + 8, 16);
  const copy = uuid.from(view);
  view.fill(0);
  uuid.toBytes(copy).fill(0);
  assert(uuid.equals(copy, id));
  const large = new Binary(null, Binary.SUBTYPE_UUID);
  large.write(bytes, 0);
  assert(uuid.equals(large, id));
  const encoded = bytes.toString('base64');
  assert.equal(uuid.toBase64(id), encoded);
  assert(uuid.equals(uuid.fromBase64(encoded), id));
  for (const invalid of [encoded + '!', encoded.slice(0, -2), 'A'.repeat(24)]) {
    assert.throws(() => uuid.fromBase64(invalid), UUIDError);
  }
});

test('JSON is stable regardless of property name and BSON round trips', () => {
  const doc = { N: id, B: id, P: id };
  const expected = { N: text, B: text, P: text };
  assert.deepEqual(JSON.parse(JSON.stringify(doc)), expected);
  assert.deepEqual(
    uuid.stringifyIds(BSON.deserialize(BSON.serialize(doc))),
    expected
  );
});

test('v7 bounds are inclusive at the start and exclusive at the end', () => {
  const generated = uuid.v7();
  const date = uuid.timestamp(generated);
  const start = uuid.v7Min(date);
  const end = uuid.v7Min(date.getTime() + 1);
  assert.deepEqual(uuid.timestamp(start), date);
  assert(Buffer.compare(start.buffer, generated.buffer) <= 0);
  assert(Buffer.compare(generated.buffer, end.buffer) < 0);
  assert.deepEqual(uuid.between(start, end), { $gte: start, $lt: end });
  assert.throws(() => uuid.timestamp(id), UUIDError);
  for (const invalid of [-1, 2 ** 48, NaN, 1.5, new Date(NaN)]) {
    assert.throws(() => uuid.v7Min(invalid), { code: 'INVALID_TIMESTAMP' });
  }
});

test('deep mapping preserves other types, aliases and source documents', () => {
  const values = [
    new Date(),
    new ObjectId(),
    Decimal128.fromString('1.2'),
    bytes,
    new Binary(bytes, 0),
    new Binary(bytes, 3),
    null,
  ];
  const book = { id: binary };
  const doc = { _id: id, books: [book, book], values };
  const result = uuid.stringifyIds(doc);
  assert.equal(result._id, text);
  assert.equal(result.books[0].id, text);
  assert.equal(result.books[0], result.books[1]);
  assert.equal(book.id, binary);
  assert.deepEqual(result.values, values);
  for (const value of values) {
    assert(result.values.includes(value));
  }
  const input = { ...result, label: text, optional: null };
  const parsed = uuid.parseIds(input, {
    paths: ['_id', 'books.*.id', 'optional', 'missing'],
  });
  assert(parsed.books[1].id instanceof UUID);
  assert.equal(parsed.label, text);
  assert.equal(parsed.optional, null);
  assert.equal(input.books[1].id, text);
  assert.throws(() => uuid.parseIds({ id: '' }, { paths: ['id'] }), UUIDError);
});

test('legacy representations match MongoDB specification vectors', () => {
  for (const [representation, hex] of Object.entries({
    javaLegacy: '7766554433221100ffeeddccbbaa9988',
    csharpLegacy: '33221100554477668899aabbccddeeff',
    pythonLegacy: '00112233445566778899aabbccddeeff',
  })) {
    const original = new Binary(Buffer.from(hex, 'hex'), 3);
    assert.equal(inspect(original).kind, 'legacy');
    const result = convert(original, { from: representation, to: 'standard' });
    assert.equal(result.toString(), '00112233-4455-6677-8899-aabbccddeeff');
    assert.equal(result.sub_type, 4);
    assert.equal(original.buffer.toString('hex'), hex);
    assert.throws(() => convert(original, { from: 'standard' }), UUIDError);
  }
  assert.throws(() => convert(id, { from: 'javaLegacy' }), UUIDError);
  assert.equal(inspect(id).kind, 'standard');
  assert.equal(inspect(uuid.toBase64(id)).kind, 'base64');
  assert(uuid.equals(convert(uuid.toBase64(id), { from: 'base64' }), id));
});

test('arbitrary 128-bit values survive bytes, text, base64 and BSON', () => {
  for (let byte = 0; byte < 256; byte++) {
    const raw = Buffer.alloc(16, byte);
    const id = uuid.from(raw);
    for (const style of ['D', 'N', 'B', 'P']) {
      assert.deepEqual(uuid.toBytes(uuid.format(id, style)), raw);
    }
    assert(uuid.equals(uuid.fromBase64(uuid.toBase64(id)), id));
    assert(uuid.equals(BSON.deserialize(BSON.serialize({ id })).id, id));
  }
});

test('v5 accepts bytes and Unicode and rejects invalid names', () => {
  assert(uuid.equals(uuid.v5('🌍', id), uuid.v5(Buffer.from('🌍'), id)));
  for (const input of [null, [], {}, 1, '\ud800']) {
    assert.throws(() => uuid.v5(input, id), UUIDError);
  }
});

test('malformed native binary storage is never formatted as a UUID', () => {
  const broken = uuid.v4();
  broken.id = Buffer.alloc(4);
  assert.equal(uuid.tryParse(broken), null);
  assert.equal(inspect(broken).kind, 'invalid');
  assert.throws(() => uuid.stringifyIds({ broken }), UUIDError);
});

test('migration rejects unsupported targets, types and ambiguous byte order', () => {
  const legacy = new Binary(bytes, 3);
  for (const input of [
    new Binary(Buffer.alloc(15), 4),
    new Binary(bytes, 0),
    null,
    '?',
    {},
  ]) {
    assert.equal(inspect(input).kind, 'invalid');
  }
  assert.equal(inspect(text).kind, 'string');
  assert.equal(inspect(bytes).kind, 'bytes');
  assert(uuid.equals(convert(bytes, { from: 'standard' }), id));
  assert.throws(() => convert(legacy, { from: 'auto' }), {
    code: 'INVALID_REPRESENTATION',
  });
  assert.throws(() => convert(text, { from: 'standard', to: 'legacy' }), {
    code: 'INVALID_REPRESENTATION',
  });
  assert.throws(() => convert(text, { from: 'pythonLegacy' }), UUIDError);
});

test('invalid document shape throws without modifying input', () => {
  for (const [value, path] of [
    [{ books: [{ id: 'bad' }] }, 'books.id'],
    [{ books: {} }, 'books.*.id'],
    [{ id: 123 }, 'id'],
    [{ book: false }, 'book.id'],
  ]) {
    const snapshot = structuredClone(value);
    assert.throws(() => uuid.parseIds(value, { paths: [path] }), UUIDError);
    assert.deepEqual(value, snapshot);
  }
  const input = [{ ids: [text, null] }, {}];
  const result = uuid.parseIds(input, { paths: ['*.ids.*'] });
  assert.deepEqual(result, [{ ids: [id, null] }, {}]);
  const cyclic = { id };
  cyclic.self = cyclic;
  const copy = uuid.stringifyIds(cyclic);
  assert.equal(copy.self, copy);
});

test('filters reject bad IDs and preserve exclusive cursor bounds', () => {
  assert.deepEqual(uuid.before(text), { $lt: id });
  assert.deepEqual(uuid.after(text), { $gt: id });
  assert.throws(() => uuid.after(''), UUIDError);
  assert.throws(() => uuid.version('1'.repeat(32)), UUIDError);
  assert.equal(uuid.isValid(text), true);
  assert.equal(uuid.version('f'.repeat(32)), 15);
  assert.throws(() => uuid.fromBase64('!'.repeat(24)), UUIDError);
  assert.throws(
    () => uuid.timestamp('00000000-0000-7000-0000-000000000000'),
    UUIDError
  );
});

test('handles binary values from a separate BSON implementation', () => {
  const foreign = {
    _bsontype: 'Binary',
    ...binary,
    length: () => 16,
  };
  assert.equal(uuid.stringifyIds(foreign), text);
  assert.equal(uuid.tryParse({ ...foreign, buffer: [] }), null);
  assert.equal(uuid.tryParse({ ...foreign, length: 16 }), null);
  const failure = new Error('unavailable');
  assert.throws(
    () =>
      uuid.tryParse({
        ...foreign,
        length() {
          throw failure;
        },
      }),
    failure
  );
  assert.equal(uuid.isValid('0'.repeat(32)), true);
});

test('literal dotted keys stay untouched and custom BSON markers are plain fields', () => {
  const doc = { 'x.id': text, x: { id: text }, _bsontype: 'User' };
  const parsed = uuid.parseIds(doc, { paths: ['x.id'] });
  assert.equal(parsed['x.id'], text);
  assert(parsed.x.id instanceof UUID);
  assert.deepEqual(uuid.stringifyIds(parsed), doc);
});
