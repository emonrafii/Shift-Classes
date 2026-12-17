# ShiftClasses

ShiftClasses is a web app for browsing available classroom periods and requesting a room booking. Administrators can manage rooms and weekly routines, then review and approve or reject booking requests.

## Highlights

- Weekly view of room availability
- Booking requests with requester role and purpose
- Admin login and protected management pages
- Room and recurring routine management
- Booking conflict checks against routines and approved requests
- Pending request review with approve/reject actions

## Stack

React, React Router, Express, MongoDB/Mongoose

## Project layout

```text
client/   React web application
server/   Express API
```

## Run locally

Requirements: Node.js, npm, and a MongoDB database.

1. Set up `server/.env` with `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, and `PORT`.
2. Start the server:

   ```bash
   cd server
   npm install
   npm start
   ```

3. In another terminal, start the client:

   ```bash
   cd client
   npm install
   npm start
   ```

The client currently expects the API at `http://localhost:3001`; run the API on that port for local development.

## Environment example

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/shiftclasses
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:3000
PORT=3001
```

## License

No license has been selected yet. All rights remain with the author unless a license is added.
