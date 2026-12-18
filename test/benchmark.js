import { table, log } from 'node:console';
import { BSON, ObjectId, UUID } from 'mongodb';
import { uuid } from 'uuid-mongodb';

const count = 50000;
const id = uuid.v7();
function measure(task) {
  for (let i = 0; i < 1000; i++) task();
  const start = performance.now();
  for (let i = 0; i < count; i++) task();
  return Math.round((count * 1000) / (performance.now() - start));
}

table(
  [
    ['Native UUID', () => new UUID()],
    ['UUIDv4', uuid.v4],
    ['UUIDv7', uuid.v7],
    ['UUIDv7 string', () => uuid.v7().toString()],
    ['ObjectId', () => new ObjectId()],
  ].map(([type, generate]) => {
    const doc = { _id: generate() };
    return {
      type,
      'BSON bytes': BSON.serialize(doc).length,
      'generate/s': measure(generate),
      'serialize/s': measure(() => BSON.serialize(doc)),
    };
  })
);
const doc = {
  _id: id,
  books: Array.from({ length: 20 }, () => ({ id: uuid.v4() })),
};
log(
  'Nested documents/s (21 UUIDs each)',
  measure(() => uuid.stringifyIds(doc))
);
