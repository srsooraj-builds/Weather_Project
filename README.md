# SunShine Weather

A modern Django weather app with real-time current weather, hourly forecast, 7-day forecast, AQI, maps, voice search, and dynamic theme support. Works without API keys using free weather data.

## Features

- Real-time weather search for cities
- Manual city search + current GPS location
- Current temperature, feels like, humidity, wind speed, pressure, visibility
- 24-hour hourly forecast and 7-day forecast
- Temperature trend chart using Chart.js
- Live AQI indicator from OpenWeatherMap
- Leaflet map with current location marker
- Weather alerts when available
- Dark mode / light mode switch
- Voice search support for city names
- Dynamic backgrounds for sun, rain, cloud, and night

## Setup

1. Activate your virtual environment:

   ```powershell
   .\venv\Scripts\Activate.ps1
   ```

2. Install dependencies:

   ```powershell
   pip install -r requirements.txt
   ```

3. (Optional) Configure API keys for enhanced features:

   The app works without API keys using Open-Meteo (free weather data), but for better accuracy and AQI data, add API keys:

   ```bash
   cp .env .env.local
   ```

   Edit `.env.local` and replace the placeholder values with your actual API keys.

   - Get your OpenWeatherMap API key from [https://openweathermap.org/api](https://openweathermap.org/api)
   - Optional: Get your WeatherAPI key from [https://www.weatherapi.com/](https://www.weatherapi.com/)

4. Run the Django server:

   ```powershell
   python manage.py runserver
   ```

5. Open `http://127.0.0.1:8000/` in your browser.

## Notes

- The app uses OpenWeatherMap for both current weather and forecast data.
- If voice search does not work, your browser may not support the Web Speech API.
- Map support uses Leaflet with OpenStreetMap tiles.
