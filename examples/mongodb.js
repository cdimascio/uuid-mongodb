import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';
import { uuid } from 'uuid-mongodb';

const client = new MongoClient(
  process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017'
);
const users = client.db('uuid_examples').collection('users');
const id = uuid.v7();

try {
  await users.insertOne({ _id: id, name: 'Mary', books: [{ id: uuid.v4() }] });
  const user = await users.findOne({ _id: uuid.from(id.toString()) });
  assert(user);
  const result = uuid.stringifyIds(user);
  assert.equal(result._id, id.toString());
  assert.equal(typeof result.books[0].id, 'string');
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} finally {
  try {
    await users.deleteOne({ _id: id });
  } finally {
    await client.close();
  }
}
