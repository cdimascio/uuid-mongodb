import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { uuid } from 'uuid-mongodb';

const client = new MongoClient(
  process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017'
);
const orders = client.db('uuid_examples').collection('orders');
const batch = uuid.v4();
const rows = ['Tea', 'Coffee', 'Juice'].map(item => ({
  _id: uuid.v7(),
  batch,
  item,
}));

// A string cursor from a URL becomes a native UUID in the query.
async function page(cursor = null) {
  const filter =
    cursor === null ? { batch } : { batch, _id: uuid.after(cursor) };
  return orders
    .find(filter)
    .sort({ _id: 1 })
    .limit(2)
    .map(uuid.stringifyIds)
    .toArray();
}

async function showPages() {
  await orders.insertMany(rows);
  const first = await page();
  const next = await page(first.at(-1)._id);
  assert.equal(first.length, 2);
  assert.equal(next.length, 1);
  assert.equal(new Set([...first, ...next].map(order => order._id)).size, 3);

  // Count IDs generated in the same millisecond as the first order.
  const ms = uuid.timestamp(first[0]._id).getTime();
  const count = await orders.countDocuments({
    batch,
    _id: uuid.between(uuid.v7Min(ms), uuid.v7Min(ms + 1)),
  });
  assert(count >= 1);
  process.stdout.write(JSON.stringify({ first, next, count }, null, 2) + '\n');
}

await showPages()
  .finally(() => orders.deleteMany({ batch }))
  .finally(() => client.close());
