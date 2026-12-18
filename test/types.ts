import { uuid, type StringifyUUIDs } from 'uuid-mongodb';
import type { Collection, ObjectId, UUID } from 'mongodb';

interface User {
  _id: UUID;
  books: { id: UUID }[];
  createdAt: Date;
  ref: ObjectId;
}
declare const users: Collection<User>;
declare const user: User;
const result: StringifyUUIDs<User> = uuid.stringifyIds(user);
const book: string = result.books[0].id;
const created: Date = result.createdAt;
const ref: ObjectId = result.ref;
users.findOne({ _id: uuid.from(result._id) });
users.find({ _id: uuid.after(result._id) });
// @ts-expect-error UUIDs are strings after serialization
const invalid: UUID = result._id;
const restored = uuid.parseIds(result, { paths: ['_id', 'books.*.id'] });
const roundTrip: User = restored;

declare const selected: ('first' | 'second')[];
declare const field: 'first' | 'second';
const pair = { first: 'one', second: 'two' };
const dynamic = uuid.parseIds(pair, { paths: selected });
// @ts-expect-error A runtime array may have selected neither field.
const maybeMissing: UUID = dynamic.first;
const single = uuid.parseIds(pair, { paths: [field] });
// @ts-expect-error A single union-valued key cannot convert both fields.
const both: { first: UUID; second: UUID } = single;

const dotted: string = uuid.parseIds({ 'x.id': 'x' }, { paths: ['x.id'] })[
  'x.id'
];
const marker: string = uuid.stringifyIds({
  _bsontype: 'User',
  id: uuid.v4(),
}).id;
