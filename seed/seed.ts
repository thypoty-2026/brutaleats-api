// Deletes the data in the five collections, then adds the sample data.
// Run it from your project folder: npm run seed
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';

// Collection names that Mongoose gives to the five models
const collections = {
  restaurants: 'restaurants',
  menuItems: 'menuitems',
  drivers: 'drivers',
  orders: 'orders',
  reviews: 'reviews',
};
type CollectionKey = keyof typeof collections;

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is missing. Copy .env.example to .env first.');
  process.exit(1);
}

const text = await readFile(new URL('./data.json', import.meta.url), 'utf8');

// Turn id and date strings into real MongoDB ids and dates
const data: Record<CollectionKey, Record<string, unknown>[]> = JSON.parse(text, (key, value) => {
  if (['_id', 'restaurant', 'driver', 'menuItem'].includes(key)) return new mongoose.Types.ObjectId(value);
  if (key === 'createdAt' || key === 'updatedAt') return new Date(value);
  return value;
});

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db!; // set once connect() has resolved

// Safety check: do not delete data in another project's database
if (db.databaseName !== 'brutaleats') {
  console.error(`Stopped. The database is "${db.databaseName}", not "brutaleats". Check MONGODB_URI.`);
  await mongoose.disconnect();
  process.exit(1);
}

for (const [key, name] of Object.entries(collections) as [CollectionKey, string][]) {
  await db.collection(name).deleteMany({});
  await db.collection(name).insertMany(data[key]);
  console.log(`${name}: ${data[key].length} documents`);
}

await mongoose.disconnect();
console.log('Seed finished');
