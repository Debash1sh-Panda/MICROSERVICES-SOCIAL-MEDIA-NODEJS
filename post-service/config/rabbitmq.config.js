const amqp = require("amqplib");
const logger = require("../utils/logger.utils");

let connection;
let channel;

const EXCHANGE_NAME = "POSTS_EXCHANGE";

async function connectRabbitMQ() {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URI);
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHANGE_NAME, "fanout", { durable: false });
    console.log("Connected to RabbitMQ ✔");

    return channel;
  } catch (error) {
    console.error("RabbitMQ Connection Error ❌", error);
    setTimeout(connectRabbitMQ, 5000); // Retry after 5 seconds
  }
}

async function publishEvent(routingKey, message) {
  try {
    if (!channel) {
      channel = await connectRabbitMQ();
    }
    channel.publish(
      EXCHANGE_NAME,
      routingKey,
      Buffer.from(JSON.stringify(message))
    );
    logger.info(`Event published to RabbitMQ: ${routingKey}`, message);
  } catch (error) {
    logger.error("Error publishing event to RabbitMQ", error);
  }
}

module.exports = { connectRabbitMQ, publishEvent };
