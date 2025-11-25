/** @format */

const tempEl = document.getElementById("tempValue");
const humEl = document.getElementById("humValue");
const recEl = document.getElementById("recommendation");
const refreshBtn = document.getElementById("refreshBtn");
const gptBtn = document.getElementById("gptBtn");

const tempBar = document.getElementById("tempBar");
const humBar = document.getElementById("humBar");
const tempNoteEl = document.getElementById("tempNote");
const humNoteEl = document.getElementById("humNote");

let currentTemp = null;
let currentHum = null;

/**
 * Convert a raw sensor value to a percentage (0–100%).
 * Used for updating gauge bar lengths.
 */
function toPercent(value, max) {
  if (value == null || isNaN(value)) return 0;
  const pct = (value / max) * 100;
  return Math.max(0, Math.min(100, pct)); // clamp between 0 and 100
}

/** Describe temperature in simple English */
function describeTemperature(t) {
  if (t < 18) return "It feels a bit cold. You may need a jacket.";
  if (t <= 27) return "The temperature is comfortable for most people.";
  return "It feels quite warm. Consider using a fan or opening a window.";
}

/** Describe humidity in simple English */
function describeHumidity(h) {
  if (h < 40) return "Humidity is low. The air may feel dry.";
  if (h <= 60) return "Humidity is in a comfortable range.";
  return "Humidity is high. The room may feel heavy or stuffy.";
}

/**
 * Fetch sensor data from the backend API.
 * Updates the UI: numbers, gauge bars, and status descriptions.
 */
async function fetchSensorData() {
  try {
    const res = await fetch("/api/sensor");
    const data = await res.json();

    currentTemp = data.temperature;
    currentHum = data.humidity;

    // Update numeric display
    tempEl.textContent = `${currentTemp.toFixed(1)} °C`;
    humEl.textContent = `${currentHum.toFixed(1)} %`;

    // Update gauge bars (temperature: 0 ~ 40, humidity: 0 ~ 100)
    const tempPct = toPercent(currentTemp, 40);
    const humPct = toPercent(currentHum, 100);

    tempBar.style.width = `${tempPct}%`;
    humBar.style.width = `${humPct}%`;

    // Update status descriptions
    tempNoteEl.textContent = describeTemperature(currentTemp);
    humNoteEl.textContent = describeHumidity(currentHum);
  } catch (err) {
    console.error(err);
    recEl.textContent = "⚠️ Failed to load sensor data.";
    tempNoteEl.textContent = "Could not load temperature.";
    humNoteEl.textContent = "Could not load humidity.";
  }
}

/**
 * Request AI recommendation from the backend (Gemini API).
 * Sends the current temperature + humidity to the server.
 */
async function requestRecommendation() {
  if (currentTemp === null || currentHum === null) {
    recEl.textContent =
      '⚠️ Sensor data not loaded yet. Click "Refresh Sensor Data" first.';
    return;
  }

  recEl.textContent = "🤖 Gemini is analyzing your environment...";

  try {
    const res = await fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        temperature: currentTemp,
        humidity: currentHum,
      }),
    });

    const data = await res.json();

    if (data.recommendation) {
      recEl.textContent = data.recommendation;
    } else {
      recEl.textContent = "⚠️ No recommendation received from the AI.";
    }
  } catch (err) {
    console.error(err);
    recEl.textContent =
      "⚠️ Error while getting recommendation from the AI assistant.";
  }
}

// Button event listeners
refreshBtn.addEventListener("click", fetchSensorData);
gptBtn.addEventListener("click", requestRecommendation);

// Load sensor data immediately when the page loads
fetchSensorData();
