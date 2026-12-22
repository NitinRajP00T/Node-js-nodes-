# Section 4: Real-World Backend Scenario Questions (1–20)

> Reference: [Express.js_And_Mongoose.js Interview Questions](file:///c:/Users/Nitin/Desktop/All_Notes/Tree_Notes/Node_TreeNode_MachineCoding/Express.js_And_Mongoose.js%20Interview%20Questions)

---

## 1. Your API takes 5 seconds to respond. How would you debug it?

**Step-by-step Debugging Approach:**
1. **Measure where time is spent:** Add request timing middleware to separate controller logic, DB queries, and third-party API calls.
2. **Inspect Database Queries:** Check for missing indexes, full collection scans (`COLLSCAN`), large payloads, or N+1 queries using `.explain("executionStats")`.
3. **Optimize Mongoose Overhead:** Use `.lean()` (returns plain JS objects instead of heavy Mongoose documents) and `.select()` (fetch only required fields).
4. **Check Event Loop / Blocking Code:** Look for synchronous operations (`fs.readFileSync`, `JSON.parse` on huge payloads, heavy loops).
5. **Check External APIs & Add Caching:** Add timeouts to `fetch`/`axios` calls and cache repeated reads with Redis.

```js
// 1. Request Timing Middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} - ${Date.now() - start}ms`);
  });
  next();
});

// 2. Inspect Slow Query & Optimize
const stats = await Order.find({ userId }).explain('executionStats');
const orders = await Order.find({ userId })
  .select('total status createdAt')
  .lean();
```

---

## 2. Two users try to purchase the last available product. How would you prevent overselling?

**Root Cause:** A classic **race condition** if you first check `if (product.stock > 0)` in JS and then save `product.stock - 1`. Both requests read `stock = 1` and both succeed.

**Solutions:**
1. **Atomic Conditional Update (Best & Simplest):** Combine check + decrement in a single atomic MongoDB operation.
2. **MongoDB Transactions (`session`):** Use when updating multiple collections (e.g., `Product` + `Order`).
3. **Optimistic Concurrency Control (`__v`):** Retry or fail if the document version changed.

```js
// Atomic check + decrement in one DB operation
const updatedProduct = await Product.findOneAndUpdate(
  { _id: productId, stock: { $gte: quantity } }, // Condition checked atomically
  { $inc: { stock: -quantity } },
  { new: true }
);

if (!updatedProduct) {
  return res.status(409).json({ message: 'Out of stock' });
}
```

---

## 3. How would you prevent duplicate user registration?

**Approach:**
- Never rely *only* on `User.findOne({ email })` because two simultaneous requests can both pass the check.
- Enforce a **unique index** on `email` at the database level (`unique: true`), normalize input (`lowercase: true`, `trim: true`), and handle MongoDB duplicate key error `11000`.

```js
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
});

// In controller / global error handler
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

---

## 4. How would you implement pagination for 1 million records?

**Why `skip()` + `limit()` fails:** `skip(900000)` still scans and discards 900,000 documents, becoming very slow on deep pages.

**Solution — Cursor-Based (Keyset) Pagination:**
- Use an indexed field (`_id` or `createdAt`) and fetch records greater/less than the last seen cursor. Time complexity stays fast ($O(\log N)$ index lookup).

```js
// GET /api/products?lastId=65a1b2c3...&limit=20
app.get('/api/products', async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const { lastId } = req.query;

  const query = lastId ? { _id: { $gt: lastId } } : {};

  const items = await Product.find(query)
    .sort({ _id: 1 })
    .limit(limit + 1) // Fetch 1 extra to check if next page exists
    .lean();

  const hasMore = items.length > limit;
  if (hasMore) items.pop();

  const nextCursor = hasMore ? items[items.length - 1]._id : null;
  res.json({ items, nextCursor, hasMore });
});
```

---

## 5. How would you handle MongoDB connection failure?

**Approach:**
1. Wrap initial `mongoose.connect()` in `try/catch` with retry logic or fail-fast so broken containers restart cleanly.
2. Listen to `mongoose.connection` events (`error`, `disconnected`, `reconnected`).
3. Expose a `/health` endpoint checking `mongoose.connection.readyState === 1`.
4. Handle graceful shutdown on `SIGINT`/`SIGTERM`.

```js
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('MongoDB connected');
  } catch (err) {
    console.error('Initial DB connection failed:', err.message);
    setTimeout(connectDB, 5000); // Retry after 5s
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});
```

---

## 6. How would you prevent unauthorized users from accessing admin APIs?

**Approach (Two Layers):**
1. **Authentication (`401 Unauthorized`):** Verify JWT token in middleware and attach `req.user`.
2. **Authorization / RBAC (`403 Forbidden`):** Check if `req.user.role` is allowed (e.g., `'admin'`). Never trust `role` passed from `req.body`.

```js
// 1. Verify JWT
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

// 2. Role Check (RBAC)
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: Admin access required' });
  }
  next();
};

app.delete('/api/admin/users/:id', authenticate, authorize('admin'), deleteUser);
```

---

## 7. How would you handle multiple simultaneous requests?

**Approach:**
1. **Non-blocking Async I/O:** Use `async/await`, `Promise.all()`, and never block the Node.js Event Loop with sync code.
2. **Connection Pooling:** Configure `maxPoolSize` in Mongoose so DB connections are reused efficiently.
3. **Offload Heavy Work:** Move CPU-heavy tasks (PDF generation, image processing, emails) to **Worker Threads** or a background job queue (**BullMQ + Redis**).
4. **Horizontal Scaling & Protection:** Run multiple Node processes (PM2 cluster mode / Kubernetes pods behind a load balancer), add **rate limiting**, and use **Redis caching**.

```js
// Configure MongoDB connection pool
await mongoose.connect(process.env.MONGO_URI, {
  maxPoolSize: 20,
  minPoolSize: 5,
});

// Run independent async calls concurrently
const [user, orders] = await Promise.all([
  User.findById(userId).lean(),
  Order.find({ userId }).lean(),
]);
```

---

## 8. How would you prevent duplicate payment processing?

**Approach:**
1. **Idempotency Key:** Require the client to send a unique `Idempotency-Key` header per checkout attempt. Store the key + response in Redis/MongoDB (with a unique index). If the same key arrives again (retry/double-click), return the stored response instead of charging again.
2. **Atomic Order State Transition:** Only process payment if order status is atomically updated from `pending` to `processing`.
3. **Idempotent Webhooks:** Verify gateway signature and track processed `eventId`s.

```js
// Atomic state lock + Idempotency key check
const order = await Order.findOneAndUpdate(
  { _id: orderId, status: 'pending', idempotencyKey: req.headers['idempotency-key'] },
  { $set: { status: 'processing' } },
  { new: true }
);

if (!order) {
  return res.status(409).json({ message: 'Payment already processed or in progress' });
}
```

---

## 9. How would you design a scalable user authentication system?

**Architecture:**
1. **Password Security:** Hash passwords using `bcrypt` (cost 10–12) or `argon2`.
2. **Dual-Token Strategy:**
   - **Access Token (JWT):** Short-lived (10–15 min), stateless verification across microservices.
   - **Refresh Token:** Long-lived (7–30 days), stored in `HttpOnly`, `Secure`, `SameSite=Strict` cookie and persisted (hashed) in DB/Redis so it can be **revoked** or rotated on logout/reuse.
3. **Security Controls:** Rate-limit `/login` and `/forgot-password`, validate inputs, and support token blacklisting/versioning (`tokenVersion`) for forced logout.

```js
const accessToken = jwt.sign(
  { id: user._id, role: user.role },
  process.env.ACCESS_SECRET,
  { expiresIn: '15m' }
);

const refreshToken = jwt.sign(
  { id: user._id, tokenVersion: user.tokenVersion },
  process.env.REFRESH_SECRET,
  { expiresIn: '7d' }
);

res.cookie('refreshToken', refreshToken, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
```

---

## 10. How would you handle millions of records efficiently?

**Best Practices:**
1. **Indexes (ESR Rule):** Equality, Sort, Range ordering on compound indexes.
2. **Projections & `.lean()`:** Select only needed fields and skip Mongoose document hydration.
3. **Streaming with `.cursor()`:** Process large exports/batches one document at a time instead of loading millions of objects into RAM.
4. **DB-Side Aggregation & `bulkWrite()`:** Aggregate in MongoDB instead of Node memory; batch inserts/updates with `bulkWrite()`.
5. **Cursor Pagination & Archiving:** Avoid `skip()`, archive cold data, use read replicas.

```js
// Stream millions of records with constant memory
const cursor = Order.find({ status: 'completed' })
  .select('orderNumber total')
  .lean()
  .cursor();

for await (const doc of cursor) {
  // Process or write chunk to response/CSV stream
}
```

---

## 11. How would you prevent a user from updating another user's data? (IDOR Prevention)

**Approach:**
1. Always get the acting user's ID from the verified token (`req.user.id`), **never** from `req.body.userId`.
2. Include ownership directly in the database query filter (`_id` AND `userId`).
3. **Whitelist allowed fields** so a user cannot inject `role: "admin"` or `isVerified: true` into `req.body`.

```js
app.patch('/api/posts/:id', authenticate, async (req, res) => {
  const { title, content } = req.body; // Whitelist fields only

  const updated = await Post.findOneAndUpdate(
    { _id: req.params.id, authorId: req.user.id }, // Ownership enforced in query
    { $set: { title, content } },
    { new: true, runValidators: true }
  );

  if (!updated) {
    return res.status(404).json({ message: 'Post not found or access denied' });
  }
  res.json(updated);
});
```

---

## 12. How would you implement soft deletion?

**Approach:**
- Add `isDeleted` (boolean, indexed) and `deletedAt` (Date) to the schema.
- Replace hard deletes with an update setting `isDeleted: true`.
- Use Mongoose `pre(/^find/)` middleware to automatically filter out deleted records on queries.

```js
const userSchema = new mongoose.Schema({
  name: String,
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
});

// Automatically exclude soft-deleted docs on find/findOne/findById
userSchema.pre(/^find/, function (next) {
  if (!this.getOptions().includeDeleted) {
    this.where({ isDeleted: false });
  }
  next();
});

// Soft delete controller
await User.findByIdAndUpdate(id, { isDeleted: true, deletedAt: new Date() });
```

---

## 13. How would you manage database indexes in production?

**Approach:**
1. **Disable `autoIndex` in production:** Automatic index creation at startup can lock/overload large production collections.
2. **Run index creation via controlled migration scripts** during low-traffic windows.
3. **Audit regularly:** Use MongoDB `.explain('executionStats')` to verify index usage and drop unused indexes (because every extra index slows down writes and consumes RAM).

```js
// Disable autoIndex in production
await mongoose.connect(process.env.MONGO_URI, {
  autoIndex: process.env.NODE_ENV !== 'production',
});

// Define compound index following ESR (Equality, Sort, Range)
orderSchema.index({ userId: 1, status: 1, createdAt: -1 });
```

---

## 14. How would you handle a failed transaction?

**Approach:**
- Start a MongoDB **session** and **transaction**.
- Pass `{ session }` to every read/write inside `try`.
- Call `commitTransaction()` on success; call `abortTransaction()` inside `catch` to roll back all partial changes; always call `session.endSession()` in `finally`. *(Requires a MongoDB Replica Set.)*

```js
const session = await mongoose.startSession();
try {
  session.startTransaction();

  await Account.updateOne({ _id: fromId }, { $inc: { balance: -amount } }, { session });
  await Account.updateOne({ _id: toId }, { $inc: { balance: amount } }, { session });

  await session.commitTransaction();
} catch (err) {
  await session.abortTransaction(); // Rollback all operations
  throw err;
} finally {
  session.endSession();
}
```

---

## 15. How would you prevent an API from being abused?

**Defense-in-Depth Measures:**
1. **Rate Limiting:** Limit requests per IP/user (`express-rate-limit` + Redis store).
2. **Input Validation & Size Limits:** Validate schemas (`Zod`/`Joi`) and cap body size (`express.json({ limit: '10kb' })`).
3. **Security Middlewares:** `helmet()` for HTTP headers, strict `CORS` origin whitelist, and sanitize against NoSQL injection (`$gt`, `$ne` objects in input).
4. **Authentication & Throttling:** Require API keys/JWT and add exponential backoff or CAPTCHA on sensitive endpoints like `/login`.

```js
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';

app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
```

---

## 16. How would you handle a large file upload?

**Approach:**
1. **Never buffer large files in memory** (`multer.memoryStorage()` causes Out-Of-Memory crashes).
2. **Best Practice — Presigned URLs (Direct-to-Cloud):** Backend generates a short-lived AWS S3 / GCS presigned URL; the client uploads the file directly to object storage, bypassing your Node server.
3. **If uploading through Node:** Stream directly to disk or S3 (`multer-s3` / `busboy`), enforce `fileSize` limits and MIME-type validation, and support chunked/resumable uploads.

```js
import multer from 'multer';

const upload = multer({
  dest: 'uploads/', // Stream to disk (not RAM)
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'application/pdf'];
    cb(null, allowed.includes(file.mimetype));
  },
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  res.json({ filename: req.file.filename });
});
```

---

## 17. How would you avoid N+1 query problems?

**What is N+1?** Fetching `N` posts (1 query) and then looping through each post to query its author (`N` more queries) = `N + 1` DB roundtrips.

**Solutions:**
1. **Batch with `$in`:** Collect all `authorIds` and fetch all authors in 1 query.
2. **Mongoose `.populate()`:** Internally batches IDs with `$in` (2 queries total instead of `N + 1`).
3. **Aggregation `$lookup`:** Performs a single server-side join in MongoDB.

```js
// BAD (N + 1 queries)
// for (const post of posts) { post.author = await User.findById(post.authorId); }

// GOOD 1: populate() (batched automatically by Mongoose)
const posts = await Post.find().populate('authorId', 'name email').lean();

// GOOD 2: $lookup (single query)
const postsWithAuthors = await Post.aggregate([
  {
    $lookup: {
      from: 'users',
      localField: 'authorId',
      foreignField: '_id',
      as: 'author',
    },
  },
]);
```

---

## 18. How would you implement caching with Redis?

**Pattern — Cache-Aside (Lazy Loading):**
1. **On Read (`GET`):** Check Redis first. If cache hit -> return immediately. If cache miss -> query MongoDB (`.lean()`), store in Redis with a TTL (`EX`), and return data.
2. **On Write (`POST`/`PUT`/`DELETE`):** Update MongoDB and **invalidate/delete** the stale Redis key.

```js
app.get('/api/products/:id', async (req, res) => {
  const cacheKey = `product:${req.params.id}`;

  const cached = await redis.get(cacheKey);
  if (cached) return res.json(JSON.parse(cached)); // Cache Hit

  const product = await Product.findById(req.params.id).lean();
  if (!product) return res.status(404).json({ message: 'Not found' });

  await redis.setEx(cacheKey, 300, JSON.stringify(product)); // TTL: 5 min
  res.json(product);
});

// Invalidate on update
await Product.findByIdAndUpdate(id, req.body);
await redis.del(`product:${id}`);
```

---

## 19. How would you handle database schema changes?

**Approach (Zero-Downtime / Expand-and-Contract):**
1. **Version your schema:** Add a `schemaVersion` field when document structures change.
2. **Backward-compatible updates:** Add new fields as optional or with `default` values first so older running app instances don't break.
3. **Migrate safely in batches:** Run an idempotent background migration script using `bulkWrite()` or cursor batches rather than updating millions of documents in one blocking query.
4. **Lazy migration (optional):** Upgrade old documents on read/save when accessed.

```js
const userSchema = new mongoose.Schema({
  name: String,
  role: { type: String, default: 'user' }, // Safe default for existing docs
  schemaVersion: { type: Number, default: 2 },
});

// Safe batched migration for old documents
await User.updateMany(
  { schemaVersion: { $exists: false } },
  { $set: { role: 'user', schemaVersion: 2 } }
);
```

---

## 20. How would you ensure data consistency between multiple collections?

**Strategies:**
1. **MongoDB ACID Transactions (`session`):** Best when multiple collections must succeed or fail together (e.g., creating an `Order` + deducting `Product` stock + updating `Wallet`).
2. **Embed instead of referencing:** If data is always read/updated together (e.g., order items inside an order), keep it in one document for single-document atomicity.
3. **Eventual Consistency (Microservices / Async):** Use the **Transactional Outbox Pattern**, MongoDB **Change Streams**, or **Saga Pattern** (compensating rollbacks) with idempotent consumers.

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

  const [order] = await Order.create(
    [{ userId, productId, qty, total: product.price * qty }],
    { session }
  );

  await session.commitTransaction();
  res.status(201).json(order);
} catch (err) {
  await session.abortTransaction();
  next(err);
} finally {
  session.endSession();
}
```
