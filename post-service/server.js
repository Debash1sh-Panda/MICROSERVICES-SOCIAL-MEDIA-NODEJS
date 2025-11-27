const express = require("express");
require("dotenv").config();
const connectionDB = require("./config/db.config.js");
const postRoute = require("./routes/post.routes.js");
const logger = require("./utils/logger.utils.js");
const helmet = require("helmet");
const cors = require("cors");
const errorHandler = require("./middlewares/error-handler.middleware.js");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const Redis = require("ioredis");
const { Console } = require("winston/lib/winston/transports/index.js");
const { connectRabbitMQ } = require("./config/rabbitmq.config.js");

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
  "/api/post",
  (req, res, next) => {
    req.redisClient = redisClient;
    next();
  },
  postRoute
);

app.use(errorHandler);

async function startServer() {
  try {
    await connectRabbitMQ();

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
  res.send("POST SERVICE");
});

process.on("unhandledRejection", (reason, promise) => {
  logger.error("unhandledrejection at:", promise, "reason:", reason);
});
