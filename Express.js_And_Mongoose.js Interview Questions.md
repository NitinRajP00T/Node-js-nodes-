## 1. Express.js Interview Questions

### Topic 1: Express Fundamentals

**1. What is Express.js?**
Express.js is a minimal, fast, unopinionated web application framework built on top of Node.js for building REST APIs and web servers.

**2. Why do we use Express.js with Node.js?**
Node's built-in `http` module requires verbose manual URL parsing, body parsing, and routing. Express simplifies this with clean routing, middleware pipelines, request/response helpers, and error handling.

**3. What are the main features of Express.js?**
- Lightweight HTTP routing (`GET`, `POST`, `PUT`, `DELETE`, etc.)
- Modular middleware architecture (`app.use()`, `express.Router()`)
- Built-in body parsing (`express.json()`, `express.urlencoded()`)
- Template engine support & static file serving
- Centralized error-handling middleware

**4. What is the difference between Node.js and Express.js?**
- **Node.js:** JavaScript runtime environment (built on V8 + libuv) that runs JS outside the browser.
- **Express.js:** A framework running *on* Node.js that streamlines building web servers and APIs.

**5. How do you create an Express server?**
```js
import express from 'express';
const app = express();

app.get('/', (req, res) => res.send('Hello Express'));
app.listen(3000, () => console.log('Server running on port 3000'));
```

**6. What is `app.listen()`?**
`app.listen(port, cb)` binds and listens for HTTP connections on the specified host and port (internally wrapping `http.createServer(app).listen(...)`).

**7. What is the difference between `app.listen()` and `http.createServer()`?**
- `app.listen()` is Express's convenience wrapper that creates an HTTP server and attaches `app` automatically.
- `http.createServer(app)` returns the raw Node `http.Server` directly (useful when attaching Socket.IO or HTTPS servers).

**8. What is routing in Express.js?**
Routing defines how an application responds to client requests for a specific URL path and HTTP method (e.g., `GET /users`, `POST /users`).

**9. What is the difference between `app.get()`, `app.post()`, `app.put()`, and `app.delete()`?**
- `app.get()`: Read/fetch resource(s) (idempotent, safe).
- `app.post()`: Create a new resource (non-idempotent).
- `app.put()`: Replace/update an entire resource (idempotent).
- `app.delete()`: Remove a resource (idempotent).

**10. What is the difference between `app.use()` and `app.get()`?**
- `app.use()` mounts middleware for **all HTTP methods** and matches path prefixes (e.g., `/api` matches `/api/users`).
- `app.get()` handles **only `GET` requests** matching the exact route pattern.

---

### Topic 2: Middleware

**11. What is middleware in Express.js?**
Functions that have access to `(req, res, next)` and execute during the request-response cycle to modify `req`/`res`, end the response, or call `next()`.

**12. How does middleware work internally?**
Express maintains an internal stack of middleware/route layers. When a request arrives, Express iterates through matching layers sequentially whenever `next()` is invoked.

**13. What is the purpose of `next()`?**
`next()` passes control to the next matching middleware or route handler in the stack.

**14. What happens if you don't call `next()`?**
If a middleware neither sends a response (`res.send`/`res.json`) nor calls `next()`, the request **hangs indefinitely** until the client times out.

**15. What is the difference between application-level and router-level middleware?**
- **Application-level:** Bound to `app` (`app.use(...)`), runs across the whole app or mounted path.
- **Router-level:** Bound to an `express.Router()` instance (`router.use(...)`), scoped only to that router's routes.

**16. What is built-in middleware?**
Middleware included out-of-the-box in Express: `express.json()`, `express.urlencoded()`, and `express.static()`.

**17. What is third-party middleware?**
External npm packages plugged into Express, such as `cors`, `helmet`, `morgan`, `compression`, `cookie-parser`, and `multer`.

**18. What is error-handling middleware?**
A special middleware with **4 parameters** `(err, req, res, next)` placed after all routes to catch and format errors centrally.

**19. What is the difference between `next()` and `next(err)`?**
- `next()` moves to the next normal middleware/route.
- `next(err)` skips all remaining normal middlewares/routes and jumps straight to the error-handling middleware `(err, req, res, next)`.

**20. What is middleware execution order?**
Middlewares execute strictly in the **top-to-bottom order** they are registered in code.

**21. How do you create custom middleware?**
```js
const addTimestamp = (req, res, next) => {
  req.requestTime = Date.now();
  next();
};
app.use(addTimestamp);
```

**22. How do you implement authentication middleware?**
```js
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};
```

**23. What is `express.json()`?**
Built-in middleware that parses incoming JSON request bodies (`Content-Type: application/json`) and populates `req.body`.

**24. What is `express.urlencoded()`?**
Built-in middleware that parses URL-encoded form payloads (`Content-Type: application/x-www-form-urlencoded`) into `req.body` (e.g., `{ extended: true }`).

**25. How do you implement request logging middleware?**
```js
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
});
```

---

### Topic 3: Routing

**26. What is `express.Router()`?**
A mini-application/modular route handler used to group related routes and middlewares into separate files (e.g., `userRoutes.js`).

**27. Why do we use separate route files?**
To keep code modular, readable, maintainable, and scalable by feature/domain rather than putting hundreds of routes in `app.js`.

**28. What are route parameters?**
Named URL segments prefixed with `:` (e.g., `/users/:id`) used to capture dynamic values into `req.params`.

**29. What is the difference between `req.params`, `req.query`, and `req.body`?**
- `req.params`: URL path parameters (`/users/:id` -> `req.params.id`).
- `req.query`: URL query string key-values (`/users?page=2` -> `req.query.page`).
- `req.body`: Request payload sent in `POST`/`PUT`/`PATCH` bodies (parsed via `express.json()`).

**30. How do you handle dynamic routes?**
```js
app.get('/users/:id/posts/:postId', (req, res) => {
  const { id, postId } = req.params;
  res.json({ id, postId });
});
```

**31. What is route chaining?**
Using `app.route('/path')` to chain multiple HTTP methods (`get`, `post`, `delete`) on the same path cleanly:
```js
app.route('/users/:id').get(getUser).put(updateUser).delete(deleteUser);
```

**32. What is `router.use()`?**
Attaches middleware or sub-routers specifically to a `Router` instance.

**33. What is the difference between `router.use()` and `router.get()`?**
`router.use()` runs for all HTTP methods and prefix matches within that router; `router.get()` matches only `GET` requests on that specific route.

**34. How do you handle 404 routes?**
Place a catch-all middleware **after** all valid routes:
```js
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});
```

**35. How do you organize routes in a large application?**
Group routes by domain/version (`routes/v1/auth.routes.js`, `routes/v1/user.routes.js`) and mount them via a central `routes/index.js` (`app.use('/api/v1', apiRouter)`).

---

### Topic 4: Request and Response

**36. What is the `req` object?**
Represents the incoming HTTP request and contains properties like `req.params`, `req.query`, `req.body`, `req.headers`, `req.cookies`, and `req.method`.

**37. What is the `res` object?**
Represents the HTTP response that Express sends back to the client (`res.status()`, `res.json()`, `res.send()`, `res.cookie()`, etc.).

**38. What is the difference between `res.send()` and `res.json()`?**
- `res.send()` accepts strings, Buffers, objects, or arrays and sets `Content-Type` automatically (`text/html` for strings, `application/json` for objects).
- `res.json()` always serializes the payload as JSON (including `null` or primitives) with `Content-Type: application/json`.

**39. What is `res.status()`?**
Sets the HTTP status code on the response and returns `res` for chaining (e.g., `res.status(201).json(data)`).

**40. What is `res.redirect()`?**
Redirects the client to another URL with a 3xx status (default `302`): `res.redirect('/login')` or `res.redirect(301, '/new-url')`.

**41. What is `res.set()`?**
Sets one or more HTTP response headers (e.g., `res.set('X-Custom-Header', 'value')`).

**42. What is `res.cookie()`?**
Sets a cookie in the `Set-Cookie` header:
```js
res.cookie('token', jwtToken, { httpOnly: true, secure: true, sameSite: 'strict', maxAge: 86400000 });
```

**43. What is `res.clearCookie()`?**
Deletes a cookie by setting its expiration in the past (`res.clearCookie('token')`). Options like `path` and `domain` should match `res.cookie()`.

**44. What is the difference between `res.end()` and `res.send()`?**
- `res.end()` (Node's raw method) ends the response without setting `Content-Type` or formatting data.
- `res.send()` (Express method) sets `Content-Type`, `Content-Length`, `ETag`, formats the body, and ends the response.

**45. How do you send custom HTTP headers?**
Using `res.set('X-Request-Id', id)` or `res.setHeader('X-Request-Id', id)` before sending the body.
### Topic 5: Error Handling

**46. How does error handling work in Express?**
Express catches synchronous errors in route handlers automatically and passes them to the error-handling middleware `(err, req, res, next)`. Asynchronous errors must be passed via `next(err)` (in Express 4) or are caught automatically in Express 5.

**47. What are synchronous and asynchronous errors?**
- **Synchronous errors:** Thrown immediately in normal code (e.g., `throw new Error('fail')`).
- **Asynchronous errors:** Happen inside Promises, `async/await`, callbacks, or timers (`await User.findById()` failing).

**48. How do you create global error-handling middleware?**
Define a 4-argument middleware at the very end of `app.js` (after all routes):
```js
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});
```

**49. What is the purpose of `try-catch` in controllers?**
To catch rejected promises / runtime errors inside `async` controllers and forward them to global error middleware via `next(err)` instead of crashing or hanging the request.

**50. What is the difference between operational and programmer errors?**
- **Operational errors:** Expected runtime problems (invalid input, DB timeout, 404 not found, duplicate email) — handle gracefully and send clear HTTP responses.
- **Programmer errors:** Bugs in code (`TypeError`, reading `undefined.x`, syntax mistakes) — log and fix in code.

**51. How do you handle rejected promises?**
Use `try/catch` with `async/await`, wrap routes with an `asyncHandler` wrapper, or attach `.catch(next)`.

**52. How do you handle MongoDB errors in Express?**
Check error properties in the global error handler:
- `err.name === 'CastError'` -> `400 Invalid ID`
- `err.code === 11000` -> `409 Duplicate key`
- `err.name === 'ValidationError'` -> `400 Validation failed`

**53. How do you create a custom API error class?**
```js
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}
```

**54. How do you avoid duplicate error-handling code?**
Create a reusable `asyncHandler` wrapper and centralize all formatting in one global error-handling middleware:
```js
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
```

**55. What is the difference between Express 4 and Express 5 error handling?**
In **Express 4**, rejected promises inside `async` routes are NOT caught automatically (you must use `try/catch` + `next(err)` or `asyncHandler`). In **Express 5**, Express natively catches rejected promises from `async` handlers and forwards them to error middleware automatically.

---

### Topic 6: Authentication and Security

**56. What is authentication?**
Verifying **who** the user is (e.g., login with email/password or verifying a JWT).

**57. What is authorization?**
Checking **what** an authenticated user is allowed to do (e.g., only `'admin'` can delete users).

**58. What is JWT?**
**JSON Web Token** — a compact, URL-safe, digitally signed token (`Header.Payload.Signature`) used for stateless authentication.

**59. How do you implement JWT authentication in Express?**
```js
// Login: sign token
const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
  expiresIn: '15m',
});

// Middleware: verify token
const decoded = jwt.verify(token, process.env.JWT_SECRET);
req.user = decoded;
```

**60. What is the difference between access tokens and refresh tokens?**
- **Access Token:** Short-lived (5–15 min), sent on every API request to access protected resources.
- **Refresh Token:** Long-lived (7–30 days), stored securely (`HttpOnly` cookie / DB) and used only to issue a new access token when it expires.

**61. What is `bcrypt`?**
A cryptographic password-hashing library that uses a built-in salt and configurable cost factor (`saltRounds`) to make brute-force attacks slow.

**62. Why should passwords be hashed?**
Hashing is one-way, so even if the database is leaked, attackers cannot read users' plaintext passwords (and unique salts prevent rainbow-table attacks).

**63. What is CORS?**
**Cross-Origin Resource Sharing** — a browser security mechanism controlling which external origins/domains can make requests to your API (configured via `cors({ origin: 'https://app.com', credentials: true })`).

**64. What is Helmet.js?**
An Express security middleware that sets safe HTTP response headers (e.g., `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, CSP) to mitigate common web vulnerabilities.

**65. What is rate limiting?**
Restricting how many requests a client/IP can make within a time window (e.g., 100 req / 15 min) to prevent brute-force attacks and DDoS/API abuse.

**66. What is CSRF?**
**Cross-Site Request Forgery** — an attack where a malicious site tricks a logged-in user's browser into sending unintended requests using stored cookies. Mitigated with `SameSite` cookies and CSRF tokens.

**67. What is XSS?**
**Cross-Site Scripting** — injecting malicious JavaScript into web pages/inputs. Mitigated by escaping/sanitizing user input, using `HttpOnly` cookies (so JS cannot read tokens), and CSP headers.

**68. How do you protect private routes?**
Attach an authentication middleware before the route handler (`router.get('/profile', protect, getProfile)`) that verifies the JWT and rejects unauthenticated requests with `401`.

**69. How do you implement role-based access control (RBAC)?**
```js
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied' });
  }
  next();
};
app.delete('/users/:id', protect, authorize('admin'), deleteUser);
```

**70. Where should JWT tokens be stored?**
- **Best practice for web apps:** **`HttpOnly`, `Secure`, `SameSite=Strict` cookies** (protects against XSS token theft).
- Avoid `localStorage` for sensitive long-lived tokens because XSS scripts can read `localStorage`.

---

### Topic 7: Advanced Express.js

**71. What is REST API architecture?**
Representational State Transfer — stateless client-server API design organized around resource URLs (`/users`, `/orders`) using standard HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and status codes.

**72. What are HTTP status codes?**
3-digit response codes indicating request outcome:
- `2xx` Success (`200 OK`, `201 Created`, `204 No Content`)
- `3xx` Redirection (`301`, `302`)
- `4xx` Client Error (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `429 Too Many Requests`)
- `5xx` Server Error (`500 Internal Server Error`, `503 Service Unavailable`)

**73. What is API versioning?**
Maintaining backward compatibility when APIs evolve, commonly via URL path (`/api/v1/users`, `/api/v2/users`) or headers (`Accept: application/vnd.api+json;version=1`).

**74. What is pagination?**
Splitting large datasets into smaller chunks using offset (`?page=2&limit=20` with `.skip().limit()`) or cursor-based pagination (`?lastId=...&limit=20`).

**75. What is filtering and sorting?**
Allowing clients to query subsets and order results via `req.query`:
```js
// GET /products?category=books&sort=-price
const products = await Product.find({ category: req.query.category })
  .sort(req.query.sort || '-createdAt');
```

**76. What is request validation?**
Validating `req.body`, `req.params`, and `req.query` before business logic runs to reject malformed/unsafe inputs early (`400 Bad Request`).

**77. What is the difference between Joi, Zod, and express-validator?**
- **Joi:** Mature schema validation library for Node.js with rich built-in rules.
- **Zod:** TypeScript-first schema validation with automatic type inference (`z.infer`).
- **express-validator:** Express middleware wrapper around `validator.js` designed directly for `req.body`/`req.params`/`req.query`.

**78. How do you handle file uploads using Multer?**
```js
import multer from 'multer';
const upload = multer({ dest: 'uploads/', limits: { fileSize: 5 * 1024 * 1024 } });

app.post('/upload', upload.single('avatar'), (req, res) => {
  res.json({ file: req.file });
});
```

**79. How do you implement centralized logging?**
Use structured loggers like **Winston** or **Pino** alongside HTTP request logging (`morgan` / `pino-http`) to write JSON logs with request IDs to stdout/files/log aggregators.

**80. How do you implement API caching?**
Cache frequent `GET` responses in **Redis** with a TTL (Cache-Aside pattern) and set HTTP `Cache-Control` headers for client/CDN caching.

**81. What is compression middleware?**
`compression()` Gzip/Brotli-compresses HTTP response bodies to reduce bandwidth and speed up payload delivery.

**82. How do you handle large request payloads?**
Set strict limits (`express.json({ limit: '10kb' })`) to block payload DoS attacks, and use **streams** (`req.pipe(...)`, `multer` disk/S3 streaming) for legitimate large uploads.

**83. What is graceful shutdown?**
Listening for `SIGTERM`/`SIGINT`, stopping new incoming connections via `server.close()`, waiting for in-flight requests to finish, closing DB/Redis connections, and exiting cleanly (`process.exit(0)`).

**84. How do you handle multiple API requests efficiently?**
Use non-blocking async I/O (`Promise.all`), DB connection pooling, Redis caching, rate limiting, and horizontal scaling (PM2 cluster / load balancer).

**85. How do you structure a production-level Express application?**
Use layered modular separation:
`src/` -> `config/` (DB, env), `routes/`, `middlewares/` (auth, validate, error), `controllers/`, `services/` (business logic), `models/`, `utils/`, `app.js`, and `server.js`.

## 2. Mongoose Interview Questions

### Topic 1: Mongoose Fundamentals

**1. What is Mongoose?**
Mongoose is an **ODM (Object Data Modeling)** library for MongoDB and Node.js that provides schema-based modeling, validation, type casting, middleware hooks, and query building.

**2. Why do we use Mongoose with MongoDB?**
MongoDB itself is schemaless; Mongoose adds structure (schemas), built-in/custom validation, relationship population (`populate()`), lifecycle hooks (`pre`/`post`), and cleaner CRUD APIs.

**3. What is the difference between MongoDB and Mongoose?**
- **MongoDB:** The actual NoSQL document database server.
- **Mongoose:** A Node.js ODM library that sits between your Express app and MongoDB to enforce schemas and simplify queries.

**4. What is ODM?**
**Object Data Modeling** — maps application JS objects to NoSQL database documents (analogous to ORM in SQL databases).

**5. What is a Schema in Mongoose?**
A blueprint defining the shape, data types, defaults, validators, and indexes of documents within a MongoDB collection.
```js
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  age: { type: Number, min: 0 },
});
```

**6. What is a Model?**
A compiled constructor created from a Schema (`mongoose.model('User', userSchema)`) used to create, read, update, and delete documents in that collection.

**7. What is a Document?**
An individual instance of a Model representing a single record stored in a MongoDB collection.

**8. What is the difference between Schema and Model?**
- **Schema:** Defines structure/rules (the blueprint).
- **Model:** The executable class/interface built from the Schema that interacts with MongoDB (`User.find()`, `User.create()`).

**9. How do you connect MongoDB using Mongoose?**
```js
await mongoose.connect(process.env.MONGO_URI);
```

**10. What is `mongoose.connect()`?**
An async method that opens Mongoose's default connection pool to MongoDB and returns a Promise.

**11. What is `mongoose.connection`?**
The default `Connection` object representing the active MongoDB connection, used to listen to lifecycle events (`connected`, `error`, `disconnected`) or close the connection.

**12. What is the difference between a collection and a document?**
- **Collection:** A group of documents (analogous to an SQL table).
- **Document:** A single BSON/JSON record inside a collection (analogous to an SQL row).

**13. What is the default `_id` field?**
MongoDB/Mongoose automatically adds a unique primary key field `_id` (of type `ObjectId` by default) to every document.

**14. What is `ObjectId`?**
A 12-byte unique identifier (4-byte timestamp + 5-byte random value + 3-byte incrementing counter) used as the default `_id` type in MongoDB.

**15. What is the purpose of `__v`?**
The internal **version key** managed by Mongoose to track document array/version revisions (used for optimistic concurrency control).

---

### Topic 2: Schema and Data Types

**16. What are Mongoose SchemaTypes?**
Configuration objects telling Mongoose how a field should be cast, validated, indexed, and stored (e.g., `{ type: String, required: true, trim: true }`).

**17. Which data types does Mongoose support?**
`String`, `Number`, `Date`, `Buffer`, `Boolean`, `Mixed`, `ObjectId`, `Array`, `Decimal128`, `Map`, `UUID`, and `BigInt`.

**18. What is the difference between `String`, `Number`, `Boolean`, and `Date`?**
- `String`: Text data (`"Nitin"`).
- `Number`: Numeric values (`25`, `99.5`).
- `Boolean`: `true` / `false` flags.
- `Date`: JavaScript `Date` timestamps (`Date.now()`).

**19. What is `required: true`?**
A built-in validator ensuring a field must have a value before saving (`required: [true, 'Email is required']`).

**20. What is `default` in a schema?**
Sets a fallback value or generator function if no value is provided (e.g., `role: { type: String, default: 'user' }`).

**21. What is `unique: true`?**
Not a validator itself — it tells Mongoose to create a **MongoDB unique index** on that field so duplicate values throw error code `11000`.

**22. What is `enum` validation?**
Restricts a field's value to a predefined list:
```js
status: { type: String, enum: ['pending', 'shipped', 'delivered'] }
```

**23. What is `min` and `max`?**
Built-in validators for `Number` and `Date` fields specifying the minimum and maximum allowed values.

**24. What is `minlength` and `maxlength`?**
Built-in validators for `String` fields restricting minimum and maximum character length.

**25. What is `trim: true`?**
A `String` schema modifier that automatically strips leading and trailing whitespace before saving.

**26. What is `lowercase: true`?**
A `String` schema modifier that automatically converts the string to lowercase (e.g., normalizing emails).

**27. What is `uppercase: true`?**
A `String` schema modifier that automatically converts the string to uppercase (e.g., country codes).

**28. What is `immutable: true`?**
Prevents a field from being modified after the document is initially created (updates to that field are ignored).

**29. What is the difference between `Mixed` and `Object`?**
`Schema.Types.Mixed` (or `{}` / `Object`) accepts any arbitrary structure without validation; Mongoose does **not** auto-detect nested changes in `Mixed` fields unless you call `doc.markModified('field')`.

**30. What are nested schemas?**
Embedding a child `Schema` inside a parent `Schema` for structured subdocuments (each subdocument gets its own validation and `_id` by default).

---

### Topic 3: CRUD Operations

**31. What is `Model.create()`?**
Creates and saves one or more documents (`await User.create({ name: 'A' })`), running full validation and `save` middleware hooks.

**32. What is `Model.insertMany()`?**
Inserts an array of documents in a single bulk DB roundtrip (`await User.insertMany([...])`), much faster for large batches.

**33. What is the difference between `create()` and `insertMany()`?**
- `create()` instantiates Mongoose documents, triggers `pre('save')`/`post('save')` hooks, and sends individual writes.
- `insertMany()` validates and sends a single bulk insert directly to MongoDB, skipping `save` middleware.

**34. What is `find()`?**
Queries the collection and returns an **array** of all matching documents (empty array `[]` if none match).

**35. What is `findOne()`?**
Returns the **first** matching document object, or `null` if no match is found.

**36. What is `findById()`?**
Shortcut for `findOne({ _id: id })` to fetch a single document by its `_id`.

**37. What is the difference between `find()` and `findOne()`?**
`find()` always returns an array (`[...]`), whereas `findOne()` returns a single document or `null`.

**38. What is `updateOne()`?**
Updates the **first** document matching the filter and returns an acknowledgement result (`modifiedCount`), not the document itself.

**39. What is `updateMany()`?**
Updates **all** documents matching the filter in a single query.

**40. What is `findByIdAndUpdate()`?**
Finds a document by `_id`, updates it atomically, and returns the document (`{ new: true }` returns the updated version):
```js
const user = await User.findByIdAndUpdate(id, { $set: req.body }, { new: true, runValidators: true });
```

**41. What is `replaceOne()`?**
Replaces the entire matching document (except `_id`) with a brand new document instead of applying partial `$set` updates.

**42. What is `deleteOne()`?**
Deletes the **first** document matching the filter and returns `{ deletedCount }`.

**43. What is `deleteMany()`?**
Deletes **all** documents matching the filter.

**44. What is `findByIdAndDelete()`?**
Finds a document by `_id`, deletes it, and returns the deleted document (or `null` if not found).

**45. What is the purpose of `{ new: true }`?**
In `findOneAndUpdate()` / `findByIdAndUpdate()`, returns the **modified** document instead of the original pre-update document (same as `returnDocument: 'after'`).

**46. What is the purpose of `{ upsert: true }`?**
Creates a **new document** automatically if no document matches the update filter.

**47. What is the difference between `$set`, `$inc`, `$push`, and `$pull`?**
- `$set`: Overwrites/sets a field value.
- `$inc`: Atomically increments/decrements a number (`{ $inc: { stock: -1 } }`).
- `$push`: Appends an item to an array.
- `$pull`: Removes matching item(s) from an array.

**48. What is `lean()`?**
Tells Mongoose to return plain JavaScript objects instead of full Mongoose Document instances — significantly faster and uses much less memory for read-only queries.

**49. What is `countDocuments()`?**
Returns the exact count of documents matching a filter (`await User.countDocuments({ active: true })`).

**50. What is `distinct()`?**
Returns an array of unique values for a specific field (`await Product.distinct('category')`).

---

### Topic 4: Query Operators

**51. What is the difference between `$eq` and `$ne`?**
- `$eq`: Matches values **equal** to a specified value.
- `$ne`: Matches values **not equal** to a specified value.

**52. What are `$gt`, `$gte`, `$lt`, and `$lte`?**
Comparison operators: Greater Than (`>`), Greater Than or Equal (`>=`), Less Than (`<`), Less Than or Equal (`<=`).

**53. What is `$in` and `$nin`?**
- `$in`: Matches any value inside a given array (`{ role: { $in: ['admin', 'editor'] } }`).
- `$nin`: Matches values **not** in the given array.

**54. What is `$and`?**
Logical AND — matches documents satisfying **all** conditions in an array (`{ $and: [{ age: { $gte: 18 } }, { active: true }] }`).

**55. What is `$or`?**
Logical OR — matches documents satisfying **at least one** condition (`{ $or: [{ role: 'admin' }, { isOwner: true }] }`).

**56. What is `$not`?**
Inverts the effect of a query expression (`{ price: { $not: { $gt: 100 } } }`).

**57. What is `$exists`?**
Matches documents that either have or do not have a field (`{ deletedAt: { $exists: false } }`).

**58. What is `$regex`?**
Performs pattern/partial string matching:
```js
await Product.find({ name: { $regex: keyword, $options: 'i' } });
```

**59. What is `$elemMatch`?**
Matches documents where at least **one** array element satisfies **all** specified conditions simultaneously (e.g., `{ scores: { $elemMatch: { subject: 'JS', score: { $gte: 80 } } } }`).

**60. What is the difference between `$push` and `$addToSet`?**
- `$push`: Always appends the value to the array (allows duplicates).
- `$addToSet`: Appends the value **only if it doesn't already exist** in the array (prevents duplicates).
### Topic 5: Relationships and Population

**61. What is `ObjectId` referencing?**
Storing the `_id` (`Schema.Types.ObjectId`) of a document from another collection along with `ref: 'ModelName'` to link related documents (normalized relationship).

**62. What is the difference between embedding and referencing?**
- **Embedding:** Storing subdocuments directly inside the parent document (fast single-query reads, ideal for small bounded 1-to-few data).
- **Referencing:** Storing `ObjectId` links to separate collections (avoids 16MB doc limit and data duplication, ideal for 1-to-many / many-to-many).

**63. What is `populate()`?**
A Mongoose method that automatically replaces referenced `ObjectId` fields with the actual documents from the referenced collection.
```js
const posts = await Post.find().populate('author', 'name email');
```

**64. How does `populate()` work?**
Mongoose first executes the main query, collects all referenced `_id`s, and then runs an extra `$in` query on the target collection in Node memory to merge them.

**65. What is the difference between `ref` and `populate()`?**
- `ref` is declared in the **Schema** to tell Mongoose which Model an `ObjectId` points to.
- `populate()` is called on a **Query** at runtime to fetch and replace those IDs with full documents.

**66. How do you populate multiple fields?**
Chain `.populate()` calls or pass an array:
```js
await Order.find().populate('user', 'name').populate('items.product', 'title price');
```

**67. How do you use nested population?**
Pass a nested `populate` object:
```js
await Post.find().populate({
  path: 'comments',
  populate: { path: 'author', select: 'name' },
});
```

**68. How do you select specific fields using `populate`?**
Pass the second argument (`'name email'`) or `select` option inside `.populate({ path: 'author', select: 'name -_id' })`.

**69. What is `match` inside `populate`?**
Filters which referenced documents get populated:
```js
await User.find().populate({ path: 'posts', match: { published: true } });
```

**70. What is the difference between MongoDB `$lookup` and Mongoose `populate()`?**
- **`$lookup`:** Runs inside MongoDB's aggregation pipeline as a single DB-side join (faster for large/filtered joins).
- **`populate()`:** Runs multiple separate queries (`find` + `$in`) and joins them in Node.js application memory.

---

### Topic 6: Validation and Middleware

**71. What is Mongoose validation?**
Rules defined in a Schema that verify field values before saving/updating, throwing a `ValidationError` if constraints fail.

**72. What are built-in validators?**
`required`, `min`/`max` (Numbers/Dates), `minlength`/`maxlength`/`match`/`enum` (Strings).

**73. How do you create custom validators?**
```js
phone: {
  type: String,
  validate: {
    validator: (v) => /^\d{10}$/.test(v),
    message: (props) => `${props.value} is not a valid 10-digit phone`,
  },
}
```

**74. What is the difference between validation and casting?**
- **Casting:** Converting input to the SchemaType first (e.g., `"42"` -> `42`, throwing `CastError` if `"abc"` is passed for `Number`).
- **Validation:** Checking business rules *after* casting succeeds (e.g., `min: 18`).

**75. What is `runValidators: true`?**
Update queries (`updateOne`, `findByIdAndUpdate`) do **not** run schema validators by default; passing `{ runValidators: true }` enables them.

**76. Why do update validators behave differently from document validators?**
In update validators, `this` refers to the **Query** (not the Document), and only the fields being updated are validated rather than the whole document.

**77. What are Mongoose middleware hooks?**
Functions (`pre` and `post`) registered on a Schema that run automatically before or after specific Mongoose operations (`save`, `validate`, `find`, `deleteOne`).

**78. What is `pre` middleware?**
Runs **before** the hooked operation executes (e.g., hashing a password before saving).

**79. What is `post` middleware?**
Runs **after** the hooked operation completes (e.g., logging, cleanup, or sending notifications).

**80. What is the difference between document and query middleware?**
- **Document middleware** (`save`, `validate`, `deleteOne` on doc): `this` is the **Document**.
- **Query middleware** (`find`, `findOne`, `updateOne`, `findOneAndUpdate`): `this` is the **Query** object.

**81. What is `pre('save')`?**
A document hook that runs right before `.save()` or `.create()` writes to MongoDB.

**82. What is `pre('find')`?**
A query hook that runs before `.find()` executes (commonly used to auto-filter `isDeleted: false`).

**83. How do you hash passwords using Mongoose middleware?**
```js
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
```

**84. Why does `findByIdAndUpdate()` not trigger `save` middleware?**
Because `findByIdAndUpdate()` sends an atomic update query directly to MongoDB without instantiating a document or calling `.save()`.

**85. What is the difference between `save()` and `findByIdAndUpdate()`?**
- `save()` loads the document into Node, runs full validation & `pre('save')` hooks, and updates modified fields.
- `findByIdAndUpdate()` performs a single atomic DB roundtrip and triggers query hooks (`findOneAndUpdate`), skipping `save` hooks.

---

### Topic 7: Indexing and Performance

**86. What is an index in MongoDB?**
A special **B-Tree** data structure storing a small sorted subset of fields so MongoDB can locate matching documents without scanning the whole collection (`COLLSCAN`).

**87. Why do we use indexes?**
To drastically speed up read queries, sorting, and uniqueness enforcement on large collections.

**88. What is a unique index?**
An index that enforces all indexed field values across the collection to be unique (`{ unique: true }`).

**89. What is a compound index?**
An index spanning multiple fields (`schema.index({ userId: 1, createdAt: -1 })`), ideally ordered by the **ESR rule** (Equality, Sort, Range).

**90. What is a text index?**
An index enabling full-text keyword search on string fields (`schema.index({ title: 'text', body: 'text' })`, queried with `$text`).

**91. What is a TTL index?**
**Time-To-Live** index on a `Date` field that automatically deletes expired documents after `expireAfterSeconds` (great for OTPs, sessions, logs):
```js
otpSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 });
```

**92. What is the difference between single-field and compound indexes?**
A single-field index indexes 1 field; a compound index indexes 2+ fields in order and also supports prefix queries on the leading field(s).

**93. What is a sparse index?**
An index that only includes documents where the indexed field **exists** (ignoring documents missing that field, useful for optional unique fields like `phone`).

**94. What is a partial index?**
An index that only indexes documents matching a specific filter expression (`partialFilterExpression`), saving index RAM and write overhead:
```js
orderSchema.index({ userId: 1 }, { partialFilterExpression: { status: 'active' } });
```

**95. How do indexes improve query performance?**
Instead of scanning $O(N)$ documents (`COLLSCAN`), MongoDB traverses the B-Tree index in $O(\log N)$ (`IXSCAN`) and fetches only matching documents.

**96. What are the disadvantages of indexes?**
- Slower writes (`insert`, `update`, `delete` must also update every index).
- Consumes extra disk space and **RAM** (working set).

**97. What is the `explain()` method?**
Diagnostic method (`Model.find(...).explain('executionStats')`) showing whether a query used `IXSCAN` or `COLLSCAN`, docs examined, and execution time.

**98. What is the difference between `lean()` and normal queries?**
Normal queries wrap results in heavy Mongoose Document objects (with getters, setters, change tracking, `.save()`). `.lean()` skips hydration and returns plain JS objects (3–5x faster reads).

**99. How do you optimize slow Mongoose queries?**
Add proper indexes (ESR), use `.lean()`, select only needed fields (`.select()`), use cursor pagination instead of `skip()`, avoid N+1 queries, and cache hot reads in Redis.

**100. What is connection pooling?**
Maintaining a reusable pool of open MongoDB TCP connections (`maxPoolSize`) so concurrent requests don't pay the overhead of opening/closing connections on every query.

---

### Topic 8: Advanced Mongoose

**101. What is aggregation?**
Server-side data processing in MongoDB that filters, groups, transforms, joins, and computes analytics directly in the database.

**102. What is the aggregation pipeline?**
An ordered array of stages (`Model.aggregate([stage1, stage2, ...])`) where the output documents of one stage flow into the next stage.

**103. What is `$match`?**
Filters documents (like `find()`). Always place `$match` as early as possible in the pipeline to leverage indexes.

**104. What is `$group`?**
Groups documents by an `_id` expression and computes accumulators like `$sum`, `$avg`, `$min`, `$max`, `$push`:
```js
await Order.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$userId', totalSpent: { $sum: '$amount' } } },
]);
```

**105. What is `$project`?**
Reshapes documents by including, excluding, renaming, or computing new fields.

**106. What is `$sort`?**
Sorts documents (`{ $sort: { createdAt: -1 } }`).

**107. What is `$limit`?**
Caps the number of documents passed to the next stage (`{ $limit: 10 }`).

**108. What is `$skip`?**
Skips a specified number of documents (`{ $skip: 20 }`).

**109. What is `$lookup`?**
Performs a left outer join with another collection inside MongoDB:
```js
{ $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } }
```

**110. What is `$unwind`?**
Deconstructs an array field into multiple separate documents — one document per array element.

**111. What is the difference between aggregation and `populate`?**
- **Aggregation (`$lookup`):** Runs entirely on MongoDB server, supports complex grouping, math, filtering, and joins in 1 query.
- **`populate()`:** Runs separate queries and joins documents in Node.js memory — simpler syntax for basic ID resolution.

**112. What are Mongoose transactions?**
Multi-document, multi-collection **ACID** operations using a MongoDB session so all operations either commit together or abort together (requires a Replica Set).

**113. What is a MongoDB session?**
A `ClientSession` (`await mongoose.startSession()`) that groups causal operations and provides the context required to run transactions.

**114. What is ACID?**
Database transaction guarantees: **Atomicity** (all-or-nothing), **Consistency** (valid state transitions), **Isolation** (concurrent transactions don't interfere), **Durability** (committed data persists).

**115. What is optimistic concurrency control?**
Preventing lost concurrent updates by checking a version key (`__v` via `optimisticConcurrency: true` in schema) so `.save()` fails with `VersionError` if another request modified the document in between.

**116. What is `bulkWrite()`?**
Executes multiple `insertOne`, `updateOne`, `updateMany`, `deleteOne`, or `replaceOne` operations in a **single** DB roundtrip:
```js
await Product.bulkWrite([
  { updateOne: { filter: { _id: id1 }, update: { $inc: { stock: -1 } } } },
  { deleteOne: { filter: { _id: id2 } } },
]);
```

**117. What is `watch()` and change streams?**
`Model.watch()` listens to MongoDB **Change Streams** in real time for `insert`, `update`, or `delete` events on a collection (requires a Replica Set).

**118. What is schema versioning?**
Adding a `schemaVersion` field to documents so evolving schemas can support backward-compatible reads and safe gradual/batch migrations.

**119. What are discriminators in Mongoose?**
An inheritance mechanism (`BaseModel.discriminator('Child', childSchema)`) storing multiple specialized document shapes inside the **same** MongoDB collection distinguished by a discriminator key (`__t`).

**120. What is the difference between `save()` and `bulkWrite()`?**
- `save()` operates on **1 document** at a time, runs full Mongoose validation + `pre`/`post('save')` hooks, and uses 1 network call per document.
- `bulkWrite()` sends **hundreds/thousands of mixed write ops** in 1 network call (dramatically faster for batch jobs), but skips Mongoose document validation and `save` hooks.

3. Practical Coding Interview Tasks
These are important because interviewers often ask you to implement functionality instead of only explaining concepts.
No.	Coding task	Topics covered
1	Create an Express server	Server fundamentals
2	Create CRUD APIs for users	Routing, controllers
3	Create custom logging middleware	Middleware
4	Create global error handler	Error handling
5	Create JWT authentication	Authentication
6	Create role-based authorization	RBAC
7	Create user registration API	Mongoose, bcrypt
8	Create login API	JWT, password comparison
9	Create product search API	Filtering, regex
10	Create pagination API	Skip, limit
11	Create sorting and filtering API	Query operators
12	Create a populate-based API	Relationships
13	Create an aggregation API	Aggregation
14	Create a password reset API	Security, tokens
15	Create a soft-delete API	Schema, update
16	Create an API with transactions	Sessions
17	Create file upload API	Multer
18	Create rate limiter middleware	Security
19	Create a bulk update API	bulkWrite
20	Optimize a slow API	Indexes, lean


## 4. Real-World Backend Scenario Questions
These questions help distinguish someone who knows syntax from someone who understands backend engineering.

### 1. Your API takes 5 seconds to respond. How would you debug it?
- **Measure time breakdown:** Add request timing middleware to isolate controller logic vs DB queries vs external API calls.
- **Inspect DB queries:** Check for missing indexes (`COLLSCAN`) with `.explain('executionStats')` and N+1 queries.
- **Reduce Mongoose overhead:** Use `.lean()` and `.select()` to return only needed fields as plain JS objects.
- **Check blocking code / external calls:** Remove sync I/O (`fs.readFileSync`), add timeouts to external requests, and cache repeated reads with Redis.

```js
// Request timing middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} - ${Date.now() - start}ms`);
  });
  next();
});

// Optimize slow query
const stats = await Order.find({ userId }).explain('executionStats');
const orders = await Order.find({ userId }).select('total status').lean();
```

### 2. Two users try to purchase the last available product. How would you prevent overselling?
- A separate `findById()` + `save()` causes a **race condition** (both read `stock = 1`).
- Use an **atomic conditional update** in MongoDB so stock check and decrement happen in a single operation (or wrap multi-collection updates in a MongoDB **Transaction**).

```js
const product = await Product.findOneAndUpdate(
  { _id: productId, stock: { $gte: quantity } },
  { $inc: { stock: -quantity } },
  { new: true }
);

if (!product) {
  return res.status(409).json({ message: 'Out of stock' });
}
```

### 3. How would you prevent duplicate user registration?
- App-level `findOne()` checks alone fail under concurrent requests.
- Enforce a **unique index** in the Mongoose schema (`unique: true`, `lowercase: true`, `trim: true`) and handle MongoDB duplicate key error `err.code === 11000` (`409 Conflict`).

```js
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
});

try {
  const user = await User.create(req.body);
  res.status(201).json(user);
} catch (err) {
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  next(err);
}
```

### 4. How would you implement pagination for 1 million records?
- `skip()` + `limit()` becomes very slow on deep pages because MongoDB still scans and discards all skipped documents.
- Use **Cursor-Based (Keyset) Pagination** on an indexed field (`_id` or `createdAt`).

```js
// GET /api/products?lastId=65a1b2c3...&limit=20
const limit = Math.min(Number(req.query.limit) || 20, 100);
const query = req.query.lastId ? { _id: { $gt: req.query.lastId } } : {};

const items = await Product.find(query)
  .sort({ _id: 1 })
  .limit(limit + 1)
  .lean();

const hasMore = items.length > limit;
if (hasMore) items.pop();
const nextCursor = hasMore ? items[items.length - 1]._id : null;
```

### 5. How would you handle MongoDB connection failure?
- Wrap startup `mongoose.connect()` in `try/catch` with retry logic or fail-fast.
- Listen to `mongoose.connection` events (`error`, `disconnected`, `reconnected`), expose `/health`, and close gracefully on `SIGINT`/`SIGTERM`.

```js
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('MongoDB connected');
  } catch (err) {
    console.error('DB connection failed:', err.message);
    setTimeout(connectDB, 5000);
  }
};

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});
```

### 6. How would you prevent unauthorized users from accessing admin APIs?
- Enforce two middlewares: **Authentication** (`401` if JWT is missing/invalid) + **Role-Based Authorization / RBAC** (`403` if `req.user.role` is not `'admin'`). Never trust `role` from `req.body`.

```js
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};

app.delete('/api/admin/users/:id', authenticate, authorize('admin'), deleteUser);
```

### 7. How would you handle multiple simultaneous requests?
- Keep Node.js handlers **non-blocking & async** (`Promise.all` for independent I/O).
- Configure MongoDB **connection pooling** (`maxPoolSize`).
- Offload CPU-heavy tasks to **Worker Threads** or job queues (**BullMQ + Redis**).
- Scale horizontally (PM2 cluster mode / multiple instances behind a load balancer) and add Redis caching + rate limiting.

```js
await mongoose.connect(process.env.MONGO_URI, { maxPoolSize: 20, minPoolSize: 5 });

const [user, orders] = await Promise.all([
  User.findById(userId).lean(),
  Order.find({ userId }).lean(),
]);
```

### 8. How would you prevent duplicate payment processing?
- Require an **`Idempotency-Key`** header per payment attempt and store it (with a unique index in DB/Redis) so retries return the original result.
- Atomically transition order status from `pending` to `processing`.
- Verify payment gateway webhooks and make webhook handlers idempotent using event IDs.

```js
const order = await Order.findOneAndUpdate(
  { _id: orderId, status: 'pending', idempotencyKey: req.headers['idempotency-key'] },
  { $set: { status: 'processing' } },
  { new: true }
);

if (!order) {
  return res.status(409).json({ message: 'Payment already processed or in progress' });
}
```

### 9. How would you design a scalable user authentication system?
- Hash passwords with `bcrypt` or `argon2`.
- Use short-lived **Access Token (JWT, ~15m)** for stateless verification + **Refresh Token (~7d)** stored in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie and hashed in DB/Redis for rotation and revocation (`tokenVersion`).
- Rate-limit `/login` and `/forgot-password`.

```js
const accessToken = jwt.sign({ id: user._id, role: user.role }, process.env.ACCESS_SECRET, {
  expiresIn: '15m',
});
const refreshToken = jwt.sign({ id: user._id, tokenVersion: user.tokenVersion }, process.env.REFRESH_SECRET, {
  expiresIn: '7d',
});

res.cookie('refreshToken', refreshToken, { httpOnly: true, secure: true, sameSite: 'strict' });
```

### 10. How would you handle millions of records efficiently?
- Create compound indexes following the **ESR rule** (Equality, Sort, Range).
- Use `.select()` and `.lean()` to minimize memory and hydration cost.
- Use **cursor pagination** for APIs, **`.cursor()` streams** for large exports, **Aggregation** for DB-side calculations, and **`bulkWrite()`** for batch writes.

```js
const cursor = Order.find({ status: 'completed' }).select('orderNumber total').lean().cursor();
for await (const doc of cursor) {
  // Stream one document at a time without loading all into RAM
}
```

### 11. How would you prevent a user from updating another user's data?
- Prevent **IDOR** by taking the user ID only from verified `req.user.id` (never `req.body.userId`), scoping the query with ownership (`{ _id, authorId: req.user.id }`), and **whitelisting** updatable fields.

```js
const { title, content } = req.body; // Only allow safe fields
const updated = await Post.findOneAndUpdate(
  { _id: req.params.id, authorId: req.user.id },
  { $set: { title, content } },
  { new: true, runValidators: true }
);
if (!updated) return res.status(404).json({ message: 'Not found or forbidden' });
```

### 12. How would you implement soft deletion?
- Add `isDeleted: { type: Boolean, default: false, index: true }` and `deletedAt: Date`.
- Update `isDeleted: true` instead of deleting the document, and add a `pre(/^find/)` hook to automatically exclude deleted records.

```js
userSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ isDeleted: false });
  }
  next();
});

// Soft delete
await User.findByIdAndUpdate(id, { isDeleted: true, deletedAt: new Date() });
```

### 13. How would you manage database indexes in production?
- Set `autoIndex: false` in production so app startup does not trigger heavy index builds.
- Build indexes via controlled deployment/migration scripts.
- Regularly verify query plans with `.explain('executionStats')` and remove unused indexes (extra indexes slow down writes).

```js
await mongoose.connect(process.env.MONGO_URI, {
  autoIndex: process.env.NODE_ENV !== 'production',
});

orderSchema.index({ userId: 1, status: 1, createdAt: -1 });
```

### 14. How would you handle a failed transaction?
- Use `mongoose.startSession()` and `session.startTransaction()` (requires a MongoDB replica set).
- Pass `{ session }` to every DB operation; call `commitTransaction()` on success, `abortTransaction()` in `catch` to roll back all writes, and `session.endSession()` in `finally`.

```js
const session = await mongoose.startSession();
try {
  session.startTransaction();
  await Account.updateOne({ _id: fromId }, { $inc: { balance: -amount } }, { session });
  await Account.updateOne({ _id: toId }, { $inc: { balance: amount } }, { session });
  await session.commitTransaction();
} catch (err) {
  await session.abortTransaction();
  throw err;
} finally {
  session.endSession();
}
```

### 15. How would you prevent an API from being abused?
- Add **rate limiting** (`express-rate-limit` + Redis), **payload size limits** (`express.json({ limit: '10kb' })`), strict **schema validation** (Zod/Joi), **Helmet** headers, **CORS** allowlist, NoSQL injection sanitization, and JWT/API-key auth.

```js
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
```

### 16. How would you handle a large file upload?
- Never buffer large files in server RAM (`memoryStorage()` causes crashes).
- Best practice: generate a **Presigned S3/GCS URL** so the client uploads directly to cloud storage.
- If uploading via Node, stream to disk/S3 (`multer` diskStorage / `multer-s3` / `busboy`) with strict `fileSize` and MIME-type limits.

```js
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/png', 'image/jpeg'].includes(file.mimetype)),
});
app.post('/api/upload', upload.single('file'), (req, res) => res.json({ file: req.file.filename }));
```

### 17. How would you avoid N+1 query problems?
- Avoid querying related docs inside a loop (`1 + N` DB calls).
- Batch IDs with `$in`, use Mongoose **`.populate()`** (internally batches with `$in`), or use Aggregation **`$lookup`** for a single-query join.

```js
// Populates all authors in 2 batched queries instead of N+1
const posts = await Post.find().populate('authorId', 'name email').lean();

// Or single-query join with $lookup
const postsWithAuthors = await Post.aggregate([
  { $lookup: { from: 'users', localField: 'authorId', foreignField: '_id', as: 'author' } },
]);
```

### 18. How would you implement caching with Redis?
- Use the **Cache-Aside** pattern: check Redis first -> on cache miss, query MongoDB with `.lean()`, save in Redis with a TTL (`setEx`), and return.
- Invalidate (`redis.del(key)`) whenever the record is updated or deleted.

```js
const cacheKey = `product:${req.params.id}`;
const cached = await redis.get(cacheKey);
if (cached) return res.json(JSON.parse(cached));

const product = await Product.findById(req.params.id).lean();
await redis.setEx(cacheKey, 300, JSON.stringify(product)); // TTL 5 min
res.json(product);

// On update/delete:
await redis.del(cacheKey);
```

### 19. How would you handle database schema changes?
- Use **zero-downtime backward-compatible migrations**: add a `schemaVersion` field, make new fields optional with safe `default` values so running code doesn't break, and run idempotent batch updates (`updateMany` / `bulkWrite`) in chunks.

```js
const userSchema = new mongoose.Schema({
  name: String,
  role: { type: String, default: 'user' },
  schemaVersion: { type: Number, default: 2 },
});

await User.updateMany(
  { schemaVersion: { $exists: false } },
  { $set: { role: 'user', schemaVersion: 2 } }
);
```

### 20. How would you ensure data consistency between multiple collections?
- Use **MongoDB ACID Transactions** (`startSession` + `startTransaction`) when writes across multiple collections must succeed or fail together.
- Embed tightly coupled sub-data inside one document when possible.
- Across distributed services, use the **Transactional Outbox Pattern**, Change Streams, or **Saga Pattern** with idempotent retries.

```js
const session = await mongoose.startSession();
try {
  session.startTransaction();
  const product = await Product.findOneAndUpdate(
    { _id: productId, stock: { $gte: qty } },
    { $inc: { stock: -qty } },
    { new: true, session }
  );
  if (!product) throw new Error('Insufficient stock');

  const [order] = await Order.create([{ userId, productId, qty }], { session });
  await session.commitTransaction();
  res.status(201).json(order);
} catch (err) {
  await session.abortTransaction();
  next(err);
} finally {
  session.endSession();
}
```

5. Interview Preparation Priority
For a 0–2 year Node.js Backend Developer interview, I recommend this order:
Priority	Subject	Questions
High	Express Fundamentals + Middleware	25
High	Routing + Error Handling	30
High	Mongoose CRUD + Schema	30
High	Authentication + JWT	20
High	Populate + Relationships	15
Medium	Validation + Hooks	15
Medium	Indexing + Performance	15
Medium	Aggregation + Transactions	15
Advanced	Production Scenarios	20