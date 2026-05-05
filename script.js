const form = document.querySelector("#weather-form");
const cityInput = document.querySelector("#city-input");
const statusText = document.querySelector("#status");
const weatherCard = document.querySelector("#weather-card");
const metrics = document.querySelector("#metrics");
const forecast = document.querySelector("#forecast");
const submitButton = form.querySelector("button");

const weatherCodes = {
  0: ["Clear sky", "\u2600"],
  1: ["Mainly clear", "\u25d2"],
  2: ["Partly cloudy", "\u2601"],
  3: ["Overcast", "\u2601"],
  45: ["Fog", "\u224b"],
  48: ["Rime fog", "\u224b"],
  51: ["Light drizzle", "\u2602"],
  53: ["Drizzle", "\u2602"],
  55: ["Heavy drizzle", "\u2602"],
  61: ["Light rain", "\u2602"],
  63: ["Rain", "\u2602"],
  65: ["Heavy rain", "\u2602"],
  71: ["Light snow", "\u2744"],
  73: ["Snow", "\u2744"],
  75: ["Heavy snow", "\u2744"],
  80: ["Rain showers", "\u2602"],
  81: ["Rain showers", "\u2602"],
  82: ["Heavy showers", "\u2602"],
  95: ["Thunderstorm", "\u26a1"],
  96: ["Thunderstorm with hail", "\u26a1"],
  99: ["Thunderstorm with hail", "\u26a1"],
};

loadLocalWeather();

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (!city) {
    showStatus("Please enter a city name.");
    return;
  }

  setLoading(true, "Checking");
  hideWeather();
  showStatus(`Looking up ${city}...`);

  try {
    const place = await getCity(city);
    const weather = await getWeather(place);
    renderWeather(place, weather);
    showStatus("");
  } catch (error) {
    showStatus(error.message);
  } finally {
    setLoading(false);
  }
});

async function loadLocalWeather() {
  setLoading(true, "Locating");
  hideWeather();
  showStatus("Checking your device location...");

  try {
    const place = await getDeviceLocation();
    const weather = await getWeather(place);
    renderWeather(place, weather);
    showStatus("");
  } catch (error) {
    try {
      showStatus("Using your network location instead...");
      const place = await getNetworkLocation();
      const weather = await getWeather(place);
      renderWeather(place, weather);
      showStatus("Weather is based on your network location, so it may be approximate.");
    } catch (networkError) {
      showStatus("Location was not available. You can search for a city instead.");
    }
  } finally {
    setLoading(false);
  }
}

async function getDeviceLocation() {
  if (!("geolocation" in navigator)) {
    throw new Error("Device location is not supported.");
  }

  const position = await getCurrentPosition();
  return {
    name: "Your device location",
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 10 * 60 * 1000,
      timeout: 10000,
    });
  });
}

async function getNetworkLocation() {
  const response = await fetch("https://ipwho.is/");
  if (!response.ok) {
    throw new Error("Could not reach the network location service.");
  }

  const data = await response.json();
  if (!data.success || !data.latitude || !data.longitude) {
    throw new Error("Network location was not available.");
  }

  const placeName = [data.city, data.region, data.country].filter(Boolean).join(", ");
  return {
    name: placeName || "Your network location",
    latitude: data.latitude,
    longitude: data.longitude,
  };
}

async function getCity(city) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: city,
    count: "10",
    language: "en",
    format: "json",
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not reach the city search service.");
  }

  const data = await response.json();
  if (!data.results?.length) {
    throw new Error("I could not find that city. Try adding a country or state.");
  }

  return pickBestCityMatch(city, data.results);
}

function pickBestCityMatch(search, results) {
  const normalizedSearch = search.toLowerCase();
  const wantsIllinois = /\b(il|illinois)\b/.test(normalizedSearch);
  const exactIllinoisMatch = results.find(
    (result) => result.name.toLowerCase() === normalizedSearch && isIllinoisMatch(result),
  );

  if (exactIllinoisMatch) {
    return exactIllinoisMatch;
  }

  if (wantsIllinois) {
    const illinoisMatch = results.find(isIllinoisMatch);
    if (illinoisMatch) {
      return illinoisMatch;
    }
  }

  const exactNameMatch = results.find((result) => result.name.toLowerCase() === normalizedSearch);
  if (exactNameMatch) {
    return exactNameMatch;
  }

  const usMatch = results.find((result) => result.country_code === "US");
  return usMatch || results[0];
}

function isIllinoisMatch(result) {
  return result.country_code === "US" && result.admin1?.toLowerCase() === "illinois";
}

async function getWeather(place) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    timezone: "auto",
    forecast_days: "3",
  });

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Could not reach the weather service.");
  }

  return response.json();
}

function renderWeather(place, weather) {
  const current = weather.current;
  const [condition, icon] = weatherCodes[current.weather_code] || ["Weather update", "\u25cb"];
  const region = [place.admin1, place.country].filter(Boolean).join(", ");

  document.querySelector("#location").textContent = `${place.name}${region ? `, ${region}` : ""}`;
  document.querySelector("#condition").textContent = condition;
  document.querySelector("#weather-icon").textContent = icon;
  document.querySelector("#temperature").textContent = `${Math.round(current.temperature_2m)}\u00b0`;
  document.querySelector("#feels-like").textContent = `${Math.round(current.apparent_temperature)}\u00b0F`;
  document.querySelector("#humidity").textContent = `${current.relative_humidity_2m}%`;
  document.querySelector("#wind").textContent = `${Math.round(current.wind_speed_10m)} mph`;

  forecast.innerHTML = weather.daily.time
    .map((date, index) => {
      const [dailyCondition, dailyIcon] = weatherCodes[weather.daily.weather_code[index]] || [
        "Forecast",
        "\u25cb",
      ];
      const day = new Intl.DateTimeFormat("en", { weekday: "short" }).format(new Date(`${date}T12:00:00`));
      const high = Math.round(weather.daily.temperature_2m_max[index]);
      const low = Math.round(weather.daily.temperature_2m_min[index]);

      return `
        <article>
          <span>${day}</span>
          <strong>${dailyIcon} ${high}\u00b0 / ${low}\u00b0</strong>
          <span>${dailyCondition}</span>
        </article>
      `;
    })
    .join("");

  weatherCard.classList.remove("is-hidden");
  metrics.classList.remove("is-hidden");
  forecast.classList.remove("is-hidden");
}

function showStatus(message) {
  statusText.textContent = message;
}

function setLoading(isLoading, label = "Checking") {
  submitButton.disabled = isLoading;
  submitButton.textContent = isLoading ? label : "Check";
}

function hideWeather() {
  weatherCard.classList.add("is-hidden");
  metrics.classList.add("is-hidden");
  forecast.classList.add("is-hidden");
}
