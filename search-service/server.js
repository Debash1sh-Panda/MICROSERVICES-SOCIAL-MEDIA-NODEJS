require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const Redis = require("ioredis");
const logger = require("./utils/logger.util.js");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const connectionDB = require("./config/db.config.js");
const searchRoute = require("./routes/search.route.js");
const errorHandler = require("./middlewares/error-handler.middleware.js");
const {
  consumeEvent,
  connectRabbitMQ,
} = require("./config/rabbitmq.config.js");
const { handlePostCreated, handlePostDeleted } = require("./eventHandler/search.event.handler.js");

const app = express();
const PORT = process.env.PORT || 5445;

connectionDB();

const redisClient = new Redis(process.env.REDIS_URI);

redisClient.on("connect", () => {
  console.log("Redis connected ✔");
});

redisClient.on("error", (err) => {
  console.error("Redis Connection Error ❌", err);
});

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info(`Recived ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${req.body}`);
  next();
});

//DDOS protection and rate limiting
const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "middleware",
  points: 50,
  duration: 1,
});

app.use((req, res, next) => {
  rateLimiter
    .consume(req.ip)
    .then(() => next())
    .catch(() => {
      logger.warn(`Rate Limit exceeded for IP: ${req.ip}`);
      res.status(429).json({ success: false, message: "Too many requests" });
    });
});

app.use(
  "/api/search",
  (req, res, next) => {
    req.redisClient = redisClient;
    next();
  },
  searchRoute
);

app.use(errorHandler);

async function startServer() {
  try {
    await connectRabbitMQ();

    // consume post.created events
    await consumeEvent("post.created", handlePostCreated);
    await consumeEvent("post.deleted", handlePostDeleted);

    app.listen(PORT, () => {
      console.log(`Server runnig on Port: ${PORT}`);
    });
  } catch (error) {
    console.error("Server Startup Error ❌", error);
    process.exit(1);
  }
}

startServer();

app.get("/", (req, res) => {
  res.send("SEARCH SERVICE");
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("unhandledrejection at:", promise, "reason:", reason);
});
