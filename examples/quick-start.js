import assert from 'node:assert/strict';
import { uuid } from 'uuid-mongodb';

// A UUIDv5 is stable across imports when both the namespace and name stay fixed.
const namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
const bookId = uuid.v5('books.example.org', namespace);
const id = uuid.v7();
const payload = {
  _id: id.toString(),
  books: [{ id: uuid.format(bookId, 'N'), title: 'Dune' }],
};

const document = uuid.parseIds(payload, { paths: ['_id', 'books.*.id'] });
assert(document._id instanceof uuid.UUID);
assert(uuid.equals(document.books[0].id, bookId));
assert(uuid.isValid(document._id, { version: 7 }));
assert.equal(uuid.tryParse('bad-id'), null);

const response = uuid.stringifyIds(document);
assert.equal(response.books[0].id, bookId.toString());
const base64 = uuid.toBase64(id);
assert(uuid.equals(uuid.fromBase64(base64), id));
assert(uuid.equals(uuid.from(uuid.toBytes(id)), id));

const formats = Object.fromEntries(
  ['D', 'N', 'B', 'P'].map(style => {
    const formatted = uuid.format(id, style);
    assert(uuid.equals(formatted, id));
    return [style, formatted];
  })
);

const output = {
  input: payload,
  storedType: document._id.constructor.name,
  generatedAt: uuid.timestamp(id),
  formats,
  base64,
  response,
};
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
