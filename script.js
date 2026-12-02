const form = document.getElementById("search-form");
const cityInput = document.getElementById("city");
const statusEl = document.getElementById("status");
const currentEl = document.getElementById("current");
const forecastEl = document.getElementById("forecast");

// Open-Meteo weather codes -> label + emoji
function describe(code) {
  if (code === 0) return { text: "Clear sky", emoji: "☀️" };
  if (code <= 3) return { text: "Partly cloudy", emoji: "⛅" };
  if (code === 45 || code === 48) return { text: "Fog", emoji: "🌫️" };
  if (code >= 51 && code <= 57) return { text: "Drizzle", emoji: "🌦️" };
  if (code >= 61 && code <= 67) return { text: "Rain", emoji: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "Snow", emoji: "❄️" };
  if (code >= 80 && code <= 82) return { text: "Rain showers", emoji: "🌧️" };
  if (code >= 95) return { text: "Thunderstorm", emoji: "⛈️" };
  return { text: "Unknown", emoji: "🌡️" };
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? "error" : "";
}

async function getLocation(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not look up that city.");
  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error("City not found. Check the spelling.");
  }
  return data.results[0];
}

async function getWeather(latitude, longitude) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load the weather.");
  return response.json();
}

function showCurrent(place, current) {
  const info = describe(current.weather_code);
  document.getElementById("place").textContent = `${place.name}, ${place.country || ""}`;
  document.getElementById("icon").textContent = info.emoji;
  document.getElementById("temp").textContent = `${Math.round(current.temperature_2m)}°C`;
  document.getElementById("condition").textContent = info.text;
  document.getElementById("details").textContent =
    `Humidity ${current.relative_humidity_2m}% · Wind ${current.wind_speed_10m} km/h`;
  currentEl.classList.remove("hidden");
}

function showForecast(daily) {
  forecastEl.innerHTML = "";
  daily.time.forEach((date, i) => {
    const info = describe(daily.weather_code[i]);
    const dayName = new Date(date).toLocaleDateString("en-US", { weekday: "short" });

    const card = document.createElement("div");
    card.className = "day";

    const name = document.createElement("div");
    name.textContent = dayName;

    const emoji = document.createElement("div");
    emoji.className = "emoji";
    emoji.textContent = info.emoji;

    const temps = document.createElement("div");
    temps.textContent = `${Math.round(daily.temperature_2m_max[i])}° / ${Math.round(daily.temperature_2m_min[i])}°`;

    card.append(name, emoji, temps);
    forecastEl.appendChild(card);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  setStatus("Loading…");
  currentEl.classList.add("hidden");
  forecastEl.innerHTML = "";

  try {
    const place = await getLocation(city);
    const weather = await getWeather(place.latitude, place.longitude);
    showCurrent(place, weather.current);
    showForecast(weather.daily);
    setStatus("");
  } catch (error) {
    setStatus(error.message || "Something went wrong. Try again.", true);
  }
});