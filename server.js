/** @format */

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const OpenAI = require("openai");
const { SerialPort } = require("serialport");
const { ReadlineParser } = require("@serialport/parser-readline");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Gemini (OpenAI-compatible endpoint)
const client = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

// Default sensor values (mock data)
let latestSensorData = {
  temperature: 25.0,
  humidity: 60.0,
};

// ====== 1. (Optional) Arduino Serial Port Setup ======
// Uncomment this section when the physical board is connected
// and you want to use real sensor data.
//
// const port = new SerialPort({
//   path: "/dev/cu.usbserial-210",
//   baudRate: 9600,
// });

// const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

// parser.on("data", (line) => {
//   try {
//     const data = JSON.parse(line);
//     if (
//       typeof data.temperature === "number" &&
//       typeof data.humidity === "number"
//     ) {
//       latestSensorData = {
//         temperature: data.temperature,
//         humidity: data.humidity,
//       };
//       console.log("Sensor updated from serial:", latestSensorData);
//     } else {
//       console.log("Invalid sensor data:", data);
//     }
//   } catch (err) {
//     // Ignore non-JSON serial output
//   }
// });

// port.on("open", () => {
//   console.log("Serial port opened.");
// });

// port.on("error", (err) => {
//   console.error("Serial port error:", err);
// });

// ====== 2. Sensor Data API ======
app.get("/api/sensor", (req, res) => {
  res.json(latestSensorData);
});

// ====== 3. Gemini AI Recommendation API ======
app.post("/api/recommend", async (req, res) => {
  try {
    const { temperature, humidity } = req.body;

    const prompt = `
You are an AI assistant for a simple IoT environment dashboard used by students.

Your tasks:
1) Read the sensor values (temperature in °C and humidity in %).
2) Briefly explain the current environmental condition.
3) Provide 1–2 practical tips (e.g., open a window, use a fan, drink water, avoid staying in this room for too long, etc.).

Rules:
- Use very simple English.
- Write exactly 2 or 3 short sentences.
- Speak directly to the user as "you".

Current sensor data:
- Temperature: ${temperature} °C
- Humidity: ${humidity} %
`;

    const completion = await client.chat.completions.create({
      model: "gemini-2.5-flash",
      messages: [
        {
          role: "system",
          content:
            "You are a friendly AI assistant that helps students understand sensor data and suggests simple actions.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const message =
      completion.choices?.[0]?.message?.content?.trim() || "No response.";

    res.json({ recommendation: message });
  } catch (error) {
    console.error("AI error:", error);
    res
      .status(500)
      .json({ error: "Failed to get recommendation from the AI assistant." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
