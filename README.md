# Article App - EVA (MongoDB, Express, React, Node)

## Setup (Node 18 or newer)
1. Create a free cluster at mongodb.com/atlas. Add a database user, allow your IP under
   Network Access, and copy the connection string.
2. Copy `server/.env.example` to `server/.env` and paste the string into `MONGO_URI`.
3. `npm run setup`
4. `npm run seed` (optional sample articles)
5. In one terminal `npm run server`, in another `npm run client`.
6. Open http://localhost:5173

## Share with your team
Deploy to a Node host such as Render:
build command `npm run setup && npm run build`, start command `npm start`,
environment variable `MONGO_URI`. Everyone using that link shares the same data.

There is no login: anyone with the link can edit or delete. Add authentication
before putting it on the public internet.
