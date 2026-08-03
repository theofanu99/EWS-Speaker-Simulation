const amqp = require("amqplib");
const { execFile } = require("child_process");
const path = require("path");
require("dotenv").config();

const RABBITMQ_URL = process.env.RABBITMQ_URL;
const COMMAND_EXCHANGE = process.env.COMMAND_EXCHANGE || "amq.topic";
const COMMAND_ROUTING_KEY =
  process.env.COMMAND_ROUTING_KEY || "tnwk.speaker.command";

const SPEAKER_GUID =
  process.env.SPEAKER_GUID || "928c3b95-9c12-466b-a2ba-e4c294706a27";

let alarmInterval = null;

const sounds = [
  path.join(__dirname, "sounds", "bee.wav"),
  path.join(__dirname, "sounds", "tiger.wav"),
];

function playSound(filePath) {
  const command = `(New-Object Media.SoundPlayer "${filePath}").PlaySync()`;

  execFile(
    "powershell.exe",
    ["-NoProfile", "-Command", command],
    (error) => {
      if (error) {
        console.error("Gagal memutar suara:", error.message);
      }
    }
  );
}

function playRandomAnimalSound() {
  const randomIndex = Math.floor(Math.random() * sounds.length);
  const selectedSound = sounds[randomIndex];

  console.log("Memutar suara:", path.basename(selectedSound));
  playSound(selectedSound);
}

function startAlarm() {
  if (alarmInterval) return;

  console.log("ALARM ON - suara hewan aktif");

  playRandomAnimalSound();

  alarmInterval = setInterval(() => {
    playRandomAnimalSound();
  }, 3000);
}

function stopAlarm() {
  if (!alarmInterval) return;

  clearInterval(alarmInterval);
  alarmInterval = null;

  console.log("ALARM OFF - suara hewan berhenti");
}

async function startSpeakerClient() {
  if (!RABBITMQ_URL) {
    console.error("RABBITMQ_URL belum diisi di .env");
    process.exit(1);
  }

  const connection = await amqp.connect(RABBITMQ_URL);
  const channel = await connection.createChannel();

  await channel.assertExchange(COMMAND_EXCHANGE, "topic", {
    durable: true,
  });

  const queue = await channel.assertQueue("", {
    exclusive: true,
    durable: false,
  });

  await channel.bindQueue(queue.queue, COMMAND_EXCHANGE, COMMAND_ROUTING_KEY);

  console.log("Speaker client connected");
  console.log("Listening routing key:", COMMAND_ROUTING_KEY);
  console.log("Speaker GUID:", SPEAKER_GUID);

  channel.consume(queue.queue, (msg) => {
    if (!msg) return;

    const payload = msg.content.toString().trim();

    console.log("COMMAND RECEIVED:", payload);

    const [guid, state] = payload.split("#");

    if (guid !== SPEAKER_GUID) {
      console.log("GUID tidak cocok, command diabaikan");
      channel.ack(msg);
      return;
    }

    if (state === "0") {
      startAlarm();
    }

    if (state === "1") {
      stopAlarm();
    }

    channel.ack(msg);
  });

  connection.on("close", () => {
    console.log("RabbitMQ connection closed");
    process.exit(1);
  });

  connection.on("error", (err) => {
    console.error("RabbitMQ error:", err.message);
  });
}

startSpeakerClient().catch((err) => {
  console.error("Speaker client error:", err.message);
});