# BrutalEats API

## How to run

1. Install the libraries: `npm install`
2. Copy `.env.example` to `.env`
3. Start MongoDB (Part 1, step 5 on the assignment page)
4. Add sample data: `npm run seed`
5. Start the server: `npm run dev`
6. Open http://localhost:3000/api/health

The code is TypeScript and runs with `tsx`. Check the types with `npm run typecheck`.

`npm run seed` deletes all data in the five collections, then adds the sample data again.

## Postman

Import `postman/BrutalEats.postman_collection.json`.
Add at least 5 requests of your own that get a 400 or 404 response.

## My answer

**Why does the order save the name and price again, and not only the menu item id?**

Write your answer here.
