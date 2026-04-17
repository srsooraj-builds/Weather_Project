// document.addEventListener('DOMContentLoaded', function () {
//     const cityInput = document.getElementById('cityInput');
//     const searchBtn = document.getElementById('searchBtn');
//     const currentLocationBtn = document.getElementById('currentLocationBtn');
//     const weatherContainer = document.getElementById('weatherContainer');
//     const quickCities = document.getElementById('quickCities');
//     const voiceBtn = document.getElementById('voiceBtn');
//     const themeToggle = document.getElementById('themeToggle');
//     const hourlyForecast = document.getElementById('hourlyForecast');
//     const dailyForecast = document.getElementById('dailyForecast');
//     const aqiValue = document.getElementById('aqiValue');
//     const aqiStatus = document.getElementById('aqiStatus');
//     const aqiLabel = document.getElementById('aqiLabel');
//     const weatherAlerts = document.getElementById('weatherAlerts');
//     const weatherCondition = document.getElementById('weatherCondition');
//     const tempChartElement = document.getElementById('tempChart');

//     let weatherChart = null;
//     let weatherMap = null;
//     let weatherMarker = null;

//     const defaultCity = 'Delhi';
//     cityInput.value = defaultCity;

//     searchBtn.addEventListener('click', getWeather);
//     cityInput.addEventListener('keypress', function (e) {
//         if (e.key === 'Enter') getWeather();
//     });

//     quickCities.addEventListener('click', function (event) {
//         const button = event.target.closest('.city-btn');
//         if (!button) return;
//         cityInput.value = button.dataset.city;
//         getWeather();
//     });

//     currentLocationBtn.addEventListener('click', getCurrentLocation);
//     voiceBtn.addEventListener('click', startVoiceSearch);
//     themeToggle.addEventListener('click', toggleTheme);

//     // FIX 6: initMap deferred until Leaflet is confirmed loaded, avoiding
//     // a race condition where `window.L` may not be defined yet on DOMContentLoaded.
//     initMapWhenReady();
//     loadTheme();
//     getWeather();

//     function showToast(message) {
//         const toastElement = document.getElementById('errorToast');
//         const toastMessage = document.getElementById('toastMessage');
//         toastMessage.textContent = message;
//         const toast = new bootstrap.Toast(toastElement);
//         toast.show();
//     }

//     async function getWeather(lat, lon) {
//         const payload = {};
//         if (typeof lat === 'number' && typeof lon === 'number') {
//             payload.lat = lat;
//             payload.lon = lon;
//         } else {
//             const city = cityInput.value.trim();
//             if (!city) {
//                 showToast('Please enter a city name!');
//                 return;
//             }
//             payload.city = city;
//         }

//         setLoading(true);

//         try {
//             const response = await fetch('/get-weather/', {
//                 method: 'POST',
//                 headers: {
//                     'Content-Type': 'application/json',
//                 },
//                 body: JSON.stringify(payload),
//             });

//             const data = await response.json();
//             if (!data.success) {
//                 showToast(data.message || 'Unable to load weather data.');
//                 return;
//             }

//             renderWeather(data);
//             weatherContainer.style.display = 'block';
//             speakWeather(data);
//         } catch (error) {
//             showToast('Network error! Please try again.');
//         } finally {
//             setLoading(false);
//         }
//     }

//     function getCurrentLocation() {
//         if (!navigator.geolocation) {
//             showToast('Geolocation is not supported by your browser.');
//             return;
//         }

//         currentLocationBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Detecting...';
//         currentLocationBtn.disabled = true;

//         navigator.geolocation.getCurrentPosition(async (position) => {
//             await getWeather(position.coords.latitude, position.coords.longitude);
//             currentLocationBtn.innerHTML = '<i class="fas fa-location-arrow me-2"></i>Use My Location';
//             currentLocationBtn.disabled = false;
//         }, () => {
//             showToast('Location access denied or unavailable.');
//             currentLocationBtn.innerHTML = '<i class="fas fa-location-arrow me-2"></i>Use My Location';
//             currentLocationBtn.disabled = false;
//         });
//     }

//     function startVoiceSearch() {
//         const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
//         if (!SpeechRecognition) {
//             showToast('Voice search is not supported in this browser.');
//             return;
//         }

//         const recognition = new SpeechRecognition();
//         recognition.lang = 'en-US';
//         recognition.interimResults = false;
//         recognition.maxAlternatives = 1;

//         recognition.start();
//         voiceBtn.innerHTML = '<i class="fas fa-microphone-alt fa-beat"></i> Listening...';

//         recognition.onresult = function (event) {
//             const transcript = event.results[0][0].transcript;
//             cityInput.value = transcript;
//             getWeather();
//         };

//         recognition.onerror = function () {
//             showToast('Voice search could not start. Try again.');
//         };

//         recognition.onend = function () {
//             voiceBtn.innerHTML = '<i class="fas fa-microphone"></i> Speak';
//         };
//     }

//     function toggleTheme() {
//         document.body.classList.toggle('dark-mode');
//         const isDark = document.body.classList.contains('dark-mode');
//         themeToggle.innerHTML = isDark
//             ? '<i class="fas fa-sun"></i> Light Mode'
//             : '<i class="fas fa-moon"></i> Dark Mode';
//         localStorage.setItem('sunshine-theme', isDark ? 'dark' : 'light');
//     }

//     function loadTheme() {
//         const savedTheme = localStorage.getItem('sunshine-theme');
//         if (savedTheme === 'dark') {
//             document.body.classList.add('dark-mode');
//             themeToggle.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
//         }
//     }

//     function setLoading(loading) {
//         const spinner = loading ? '<i class="fas fa-spinner fa-spin me-2"></i>' : '<i class="fas fa-search me-2"></i>';
//         searchBtn.innerHTML = loading ? `${spinner}Searching...` : `${spinner}Search`;
//         searchBtn.disabled = loading;
//     }

//     function renderWeather(data) {
//         document.getElementById('cityName').textContent = `${data.city}${data.country ? ', ' + data.country : ''}`;
//         document.getElementById('temperature').textContent = `${data.temp}°`;
//         document.getElementById('description').textContent = capitalize(data.description);
//         document.getElementById('feelsLike').textContent = `${data.feels_like}°`;
//         document.getElementById('humidity').textContent = `${data.humidity}%`;
//         document.getElementById('windSpeed').textContent = `${data.wind} m/s`;
//         document.getElementById('windDir').textContent = data.wind_direction;
//         document.getElementById('pressure').textContent = `${data.pressure} hPa`;
//         // FIX 7: Backend already converts visibility to km — display it directly.
//         // Original code did `Math.round(data.visibility / 1000)` which double-divided.
//         document.getElementById('visibility').textContent = `${data.visibility} km`;
//         document.getElementById('sunrise').textContent = formatTime(data.sunrise, data.timezone);
//         document.getElementById('sunset').textContent = formatTime(data.sunset, data.timezone);
//         weatherCondition.textContent = data.weather_main;

//         const iconUrl = `https://openweathermap.org/img/wn/${data.icon}@4x.png`;
//         document.getElementById('weatherIcon').src = iconUrl;

//         updateAqi(data.aqi_value, data.aqi_label, data.aqi_color);
//         updateAlerts(data.alerts);
//         updateHourly(data.hourly, data.timezone);
//         updateDaily(data.daily, data.timezone);
//         renderChart(data.hourly, data.timezone);
//         updateMap(data.coord.lat, data.coord.lon);
//         updateBackground(data.weather_main, data.is_night);
//     }

//     function updateAqi(value, label, color) {
//         aqiValue.textContent = value || '--';
//         aqiStatus.textContent = label || 'Unavailable';
//         aqiLabel.textContent = label || 'N/A';
//         aqiLabel.style.backgroundColor = color || '#64748b';
//         aqiValue.style.borderColor = color || '#64748b';
//     }

//     function updateAlerts(alerts) {
//         if (!alerts || alerts.length === 0) {
//             weatherAlerts.textContent = 'No alerts for this location.';
//             return;
//         }

//         weatherAlerts.innerHTML = alerts
//             .map(alert => `<div class="alert-item mb-3"><strong>${alert.event}</strong><p class="mb-0">${alert.description}</p></div>`)
//             .join('');
//     }

//     function updateHourly(hourly, timezone) {
//         hourlyForecast.innerHTML = '';
//         hourly.slice(0, 24).forEach(hour => {
//             const item = document.createElement('div');
//             item.className = 'hourly-card';
//             item.innerHTML = `
//                 <div class="small text-muted mb-2">${formatHour(hour.dt, timezone)}</div>
//                 <img src="https://openweathermap.org/img/wn/${hour.icon}@2x.png" alt="${hour.description}">
//                 <div class="mt-2 fw-bold">${hour.temp}°</div>
//             `;
//             hourlyForecast.appendChild(item);
//         });
//     }

//     function updateDaily(daily, timezone) {
//         dailyForecast.innerHTML = '';
//         daily.slice(0, 7).forEach(day => {
//             const card = document.createElement('div');
//             card.className = 'col';
//             card.innerHTML = `
//                 <div class="card daily-item h-100 p-3 border-0 shadow-sm">
//                     <div class="d-flex justify-content-between align-items-center mb-3">
//                         <span class="fw-semibold">${formatDay(day.dt, timezone)}</span>
//                         <img class="daily-day-icon" src="https://openweathermap.org/img/wn/${day.icon}@2x.png" alt="${day.description}">
//                     </div>
//                     <p class="small text-muted mb-2">${capitalize(day.description)}</p>
//                     <div class="d-flex justify-content-between align-items-center fw-bold">
//                         <span>${day.temp_max}°</span>
//                         <span class="text-muted">${day.temp_min}°</span>
//                     </div>
//                 </div>
//             `;
//             dailyForecast.appendChild(card);
//         });
//     }

//     function renderChart(hourly, timezone) {
//         const labels = hourly.slice(0, 24).map(item => formatHour(item.dt, timezone));
//         const temps = hourly.slice(0, 24).map(item => item.temp);

//         const chartData = {
//             labels: labels,
//             datasets: [{
//                 label: 'Temperature (°C)',
//                 data: temps,
//                 borderColor: '#0284c7',
//                 backgroundColor: 'rgba(2, 132, 199, 0.2)',
//                 fill: true,
//                 tension: 0.35,
//                 pointRadius: 3,
//             }],
//         };

//         const chartConfig = {
//             type: 'line',
//             data: chartData,
//             options: {
//                 responsive: true,
//                 plugins: {
//                     legend: { display: false },
//                     tooltip: {
//                         callbacks: {
//                             label: ctx => `${ctx.parsed.y}°C`,
//                         },
//                     },
//                 },
//                 scales: {
//                     x: { grid: { display: false } },
//                     y: { ticks: { callback: value => `${value}°` } },
//                 },
//             },
//         };

//         if (weatherChart) {
//             weatherChart.data = chartData;
//             weatherChart.update();
//             return;
//         }

//         weatherChart = new Chart(tempChartElement, chartConfig);
//     }

//     // FIX 6: Poll for Leaflet being available before calling L.map().
//     // This prevents a crash when the Leaflet script loads after DOMContentLoaded.
//     function initMapWhenReady() {
//         if (window.L) {
//             initMap();
//         } else {
//             const interval = setInterval(() => {
//                 if (window.L) {
//                     clearInterval(interval);
//                     initMap();
//                 }
//             }, 100);
//         }
//     }

//     function initMap() {
//         const mapEl = document.getElementById('weatherMap');
//         if (!mapEl) return;
//         weatherMap = L.map('weatherMap', { scrollWheelZoom: false }).setView([28.66, 77.21], 5);
//         L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
//             maxZoom: 18,
//             attribution: '&copy; OpenStreetMap contributors',
//         }).addTo(weatherMap);
//         weatherMarker = L.marker([28.66, 77.21]).addTo(weatherMap);
//     }

//     function updateMap(lat, lon) {
//         if (!weatherMap || !weatherMarker) return;
//         weatherMap.setView([lat, lon], 7);
//         weatherMarker.setLatLng([lat, lon]);
//     }

//     function updateBackground(condition, isNight) {
//         const body = document.body;
//         body.classList.remove('weather-sunny', 'weather-cloudy', 'weather-rain', 'weather-night', 'weather-fog');

//         const normalized = condition.toLowerCase();
//         if (normalized.includes('rain') || normalized.includes('drizzle') || normalized.includes('thunderstorm')) {
//             body.classList.add('weather-rain');
//         } else if (normalized.includes('cloud')) {
//             body.classList.add('weather-cloudy');
//         } else if (normalized.includes('snow') || normalized.includes('sleet') || normalized.includes('ice')) {
//             body.classList.add('weather-fog');
//         } else if (isNight) {
//             body.classList.add('weather-night');
//         } else {
//             body.classList.add('weather-sunny');
//         }
//     }

//     function formatHour(timestamp, timezone) {
//         return new Intl.DateTimeFormat('en-US', {
//             hour: 'numeric',
//             hour12: true,
//             timeZone: timezone,
//         }).format(new Date(timestamp * 1000));
//     }

//     function formatDay(timestamp, timezone) {
//         return new Intl.DateTimeFormat('en-US', {
//             weekday: 'short',
//             timeZone: timezone,
//         }).format(new Date(timestamp * 1000));
//     }

//     function formatTime(timestamp, timezone) {
//         return new Intl.DateTimeFormat('en-US', {
//             hour: '2-digit',
//             minute: '2-digit',
//             hour12: false,
//             timeZone: timezone,
//         }).format(new Date(timestamp * 1000));
//     }

//     function capitalize(text) {
//         if (!text) return '';
//         return text.charAt(0).toUpperCase() + text.slice(1);
//     }

//     function speakWeather(data) {
//         if (!window.speechSynthesis) return;
//         const message = `Currently in ${data.city}, ${data.description}. Temperature is ${data.temp} degrees, feels like ${data.feels_like}. Humidity is ${data.humidity} percent with wind from the ${data.wind_direction}.`;
//         window.speechSynthesis.cancel();
//         const utterance = new SpeechSynthesisUtterance(message);
//         utterance.rate = 1;
//         window.speechSynthesis.speak(utterance);
//     }
// });