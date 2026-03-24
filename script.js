const apiKey = "ad0db54ae1813b416f1992ad3215a012";
const elements = {
  cityInput: document.getElementById("cityInput"),
  searchBtn: document.getElementById("searchBtn"),
  geoBtn: document.getElementById("geoBtn"),
  cityName: document.getElementById("cityName"),
  temp: document.getElementById("temperature"),
  desc: document.getElementById("description"),
  hum: document.getElementById("humidity"),
  wind: document.getElementById("windSpeed"),
  feels: document.getElementById("feelsLike"),
  icon: document.getElementById("weatherIcon"),
  date: document.getElementById("date"),
  aqi: document.getElementById("aqiLevel"),
  lastUpdated: document.getElementById("lastUpdated"),
  history: document.getElementById("historyList"),
  unitToggle: document.getElementById("unitCheckbox"),
  weatherCard: document.getElementById("weatherMain"),
  chartBox: document.querySelector(".chart-section"),
};

let units = "metric";
let myChart = null;
let refreshInterval = null;

const bgImages = {
  Clear:
    "https://images.unsplash.com/photo-1506466010722-395aa2bef877?auto=format&fit=crop&w=1920",
  Clouds:
    "https://images.unsplash.com/photo-1534088568595-a066f410bcda?auto=format&fit=crop&w=1920",
  Rain: "https://images.unsplash.com/photo-1519692938311-58ba5324888e?auto=format&fit=crop&w=1920",
  Snow: "https://images.unsplash.com/photo-1478265409131-1f65c88f965c?auto=format&fit=crop&w=1920",
  Default:
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1920",
};

async function getWeather(city) {
  if (!city) return;
  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=${units}&appid=${apiKey}`,
    );
    const data = await response.json();
    if (data.cod !== 200) throw new Error(data.message);

    updateDisplay(data);
    getForecast(city);
    getAQI(data.coord.lat, data.coord.lon);
    saveHistory(data.name);
    setupAutoRefresh(data.name);
  } catch (err) {
    alert("Error: " + err.message);
  }
}

function setupAutoRefresh(city) {
  if (refreshInterval) clearInterval(refreshInterval);
  refreshInterval = setInterval(() => getWeather(city), 600000); // 10 mins
}

async function getForecast(city) {
  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=${units}&appid=${apiKey}`,
  );
  const data = await res.json();
  const timeline = data.list.slice(0, 8);
  renderChart(
    timeline.map((t) => t.dt_txt.split(" ")[1].slice(0, 5)),
    timeline.map((t) => t.main.temp),
  );
}

async function getAQI(lat, lon) {
  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`,
  );
  const data = await res.json();
  const levels = ["Excellent", "Good", "Fair", "Poor", "Hazardous"];
  elements.aqi.innerText = levels[data.list[0].main.aqi - 1];
}

function updateDisplay(data) {
  elements.cityName.innerText = `${data.name}, ${data.sys.country}`;
  elements.temp.innerText = `${Math.round(data.main.temp)}°`;
  elements.desc.innerText = data.weather[0].description.toUpperCase();
  elements.hum.innerText = `${data.main.humidity}%`;
  elements.wind.innerText = `${data.wind.speed} ${units === "metric" ? "km/h" : "mph"}`;
  elements.feels.innerText = `${Math.round(data.main.feels_like)}°`;
  elements.icon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@4x.png`;
  elements.date.innerText = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  elements.lastUpdated.innerText = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  document.body.style.backgroundImage = `url('${bgImages[data.weather[0].main] || bgImages.Default}')`;
  elements.weatherCard.classList.remove("hidden");
  elements.chartBox.classList.remove("hidden");
}

function renderChart(labels, values) {
  const ctx = document.getElementById("tempChart").getContext("2d");
  if (myChart) myChart.destroy();
  myChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          data: values,
          borderColor: "#e67e22",
          backgroundColor: "rgba(230, 126, 34, 0.2)",
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: "#fff",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          grid: { color: "rgba(255,255,255,0.1)" },
          ticks: { color: "#fff" },
        },
        x: { grid: { display: false }, ticks: { color: "#fff" } },
      },
    },
  });
}

function saveHistory(city) {
  let list = JSON.parse(localStorage.getItem("weatherHistory")) || [];
  list = [city, ...list.filter((item) => item !== city)].slice(0, 5);
  localStorage.setItem("weatherHistory", JSON.stringify(list));
  showHistory();
}

function showHistory() {
  const list = JSON.parse(localStorage.getItem("weatherHistory")) || [];
  elements.history.innerHTML = list
    .map((city) => `<li onclick="getWeather('${city}')">${city}</li>`)
    .join("");
}

elements.searchBtn.onclick = () => getWeather(elements.cityInput.value);
elements.cityInput.onkeypress = (e) => {
  if (e.key === "Enter") getWeather(elements.cityInput.value);
};

elements.unitToggle.onchange = () => {
  units = elements.unitToggle.checked ? "imperial" : "metric";
  const currentCity = elements.cityName.innerText.split(",")[0];
  if (currentCity !== "Loading...") getWeather(currentCity);
};

elements.geoBtn.onclick = () => {
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&units=${units}&appid=${apiKey}`,
      );
      const data = await res.json();
      updateDisplay(data);
      getForecast(data.name);
    },
    () => alert("Location denied."),
  );
};

showHistory();
