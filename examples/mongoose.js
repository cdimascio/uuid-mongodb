import assert from 'node:assert/strict';
import mongoose, { Schema } from 'mongoose';
import { uuid } from 'uuid-mongodb';

const User = mongoose.model(
  'User',
  new Schema({
    _id: { type: Schema.Types.UUID, default: () => uuid.v7().toString() },
    name: String,
    manager: { type: Schema.Types.UUID, ref: 'User' },
  })
);
await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017', {
  dbName: 'uuid_examples',
});
const manager = new User({ name: 'Mary' });
const user = new User({ name: 'Sam', manager: manager._id });
try {
  await manager.save();
  await user.save();
  const result = await User.findById(user._id).populate('manager').lean();
  const doc = uuid.stringifyIds(result);
  assert.equal(doc.manager.name, 'Mary');
  assert.equal(doc.manager._id, manager._id.toString());
  process.stdout.write(JSON.stringify(doc, null, 2) + '\n');
} finally {
  try {
    await User.deleteMany({ _id: { $in: [user._id, manager._id] } });
  } finally {
    await mongoose.disconnect();
  }
}
