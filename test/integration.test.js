import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { uuid } from 'uuid-mongodb';

test(
  'UUIDv7 time bounds and keyset pagination',
  { skip: !process.env.MONGODB_URI },
  async () => {
    const client = new MongoClient(process.env.MONGODB_URI);
    const collection = client
      .db('uuid_examples')
      .collection('page_' + uuid.v4());
    try {
      const expected = process.env.EXPECTED_MONGODB_SERVER;
      if (expected) {
        const { version } = await client.db('admin').command({ buildInfo: 1 });
        assert(
          version === expected || version.startsWith(expected + '.'),
          `Expected MongoDB ${expected}, got ${version}`
        );
      }
      const ids = [1, 2, 3, 4].map(uuid.v7Min);
      await collection.insertMany(ids.map(_id => ({ _id })));
      const find = filter =>
        collection
          .find({ _id: filter })
          .sort({ _id: 1 })
          .map(doc => doc._id.toString())
          .toArray();
      assert.deepEqual(
        await find(uuid.after(ids[1].toString())),
        ids.slice(2).map(String)
      );
      assert.deepEqual(
        await find(uuid.before(ids[2])),
        ids.slice(0, 2).map(String)
      );
      assert.deepEqual(
        await find(uuid.between(ids[1], ids[3])),
        ids.slice(1, 3).map(String)
      );
    } finally {
      try {
        await collection.drop();
      } finally {
        await client.close();
      }
    }
  }
);
