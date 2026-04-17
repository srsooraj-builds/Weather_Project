import json
import os
import datetime

import requests
from django.http import JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt
from dotenv import load_dotenv

load_dotenv()
API_KEY = os.getenv('OPENWEATHER_API_KEY')
AQI_LABELS = {1: 'Good', 2: 'Fair', 3: 'Moderate', 4: 'Poor', 5: 'Very Poor'}
AQI_COLORS = {1: '#16a34a', 2: '#d97706', 3: '#ea580c', 4: '#dc2626', 5: '#831843'}


def home(request):
    return render(request, 'home.html')


def format_direction(degrees):
    directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    index = round(degrees / 45) % 8
    return directions[index]


@csrf_exempt
def get_weather(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Invalid request method!'})

    try:
        data = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'success': False, 'message': 'Invalid JSON payload!'})

    city = data.get('city')
    lat = data.get('lat')
    lon = data.get('lon')

    if lat is not None and lon is not None:
        location_query = f'{lat},{lon}'
    elif city:
        location_query = city
    else:
        return JsonResponse({'success': False, 'message': 'City or coordinates required!'})

    if API_KEY:
        return get_weather_openweather(location_query, lat, lon, city)
    else:
        return get_weather_openmeteo(location_query, lat, lon, city)


# ---------------------------------------------------------------------------
# OpenWeatherMap path — uses only FREE-tier endpoints:
#   /data/2.5/weather      (current weather)
#   /data/2.5/forecast     (3-hourly, 5-day — free)
#   /data/2.5/air_pollution (free)
#
# The /onecall endpoint requires a paid subscription and returned
# "401 Invalid API key" for free-tier keys, causing the repeated toast.
# ---------------------------------------------------------------------------

def get_weather_openweather(location_query, lat, lon, city):
    if lat is not None and lon is not None:
        current_url = (
            f'https://api.openweathermap.org/data/2.5/weather'
            f'?lat={lat}&lon={lon}&appid={API_KEY}&units=metric'
        )
    else:
        current_url = (
            f'https://api.openweathermap.org/data/2.5/weather'
            f'?q={city}&appid={API_KEY}&units=metric'
        )

    try:
        current_response = requests.get(current_url, timeout=10)
        current_data = current_response.json()
        if current_response.status_code != 200:
            # Invalid key, city not found, etc. — silently fall back to Open-Meteo
            return get_weather_openmeteo(location_query, lat, lon, city)

        latitude = current_data['coord']['lat']
        longitude = current_data['coord']['lon']

        # 5-day / 3-hour forecast (free tier)
        forecast_url = (
            f'https://api.openweathermap.org/data/2.5/forecast'
            f'?lat={latitude}&lon={longitude}&appid={API_KEY}&units=metric'
        )
        forecast_response = requests.get(forecast_url, timeout=10)
        forecast_data = forecast_response.json() if forecast_response.status_code == 200 else {}

        # AQI (free tier)
        aqi_value, aqi_label, aqi_color = None, 'Unavailable', '#64748b'
        pollution_url = (
            f'https://api.openweathermap.org/data/2.5/air_pollution'
            f'?lat={latitude}&lon={longitude}&appid={API_KEY}'
        )
        pollution_response = requests.get(pollution_url, timeout=10)
        if pollution_response.status_code == 200:
            pollution_data = pollution_response.json()
            if pollution_data.get('list'):
                aqi_value = pollution_data['list'][0]['main']['aqi']
                aqi_label = AQI_LABELS.get(aqi_value, 'Unavailable')
                aqi_color = AQI_COLORS.get(aqi_value, '#64748b')

        return JsonResponse(
            transform_openweather(current_data, forecast_data, aqi_value, aqi_label, aqi_color)
        )

    except requests.RequestException:
        return get_weather_openmeteo(location_query, lat, lon, city)


def transform_openweather(current_data, forecast_data, aqi_value, aqi_label, aqi_color):
    current_weather = current_data['weather'][0]
    current_main = current_data['main']
    current_wind = current_data.get('wind', {})
    latitude = current_data['coord']['lat']
    longitude = current_data['coord']['lon']

    # /forecast gives 3-hourly items — take first 8 for a 24-hour view
    hourly = []
    for item in forecast_data.get('list', [])[:8]:
        hourly.append({
            'dt': item['dt'],
            'temp': round(item['main']['temp']),
            'icon': item['weather'][0]['icon'],
            'description': item['weather'][0]['description'],
        })

    # Group by date for daily summary
    daily_map = {}
    for item in forecast_data.get('list', []):
        date_key = datetime.datetime.utcfromtimestamp(item['dt']).strftime('%Y-%m-%d')
        if date_key not in daily_map:
            daily_map[date_key] = {
                'dt': item['dt'],
                'temps': [],
                'icon': item['weather'][0]['icon'],
                'description': item['weather'][0]['description'],
            }
        daily_map[date_key]['temps'].append(item['main']['temp'])

    daily = []
    for date_key, day in sorted(daily_map.items())[:7]:
        daily.append({
            'dt': day['dt'],
            'temp_min': round(min(day['temps'])),
            'temp_max': round(max(day['temps'])),
            'icon': day['icon'],
            'description': day['description'],
        })

    return {
        'success': True,
        'city': current_data.get('name', ''),
        'country': current_data['sys'].get('country', ''),
        'temp': round(current_main['temp']),
        'feels_like': round(current_main['feels_like']),
        'humidity': current_main['humidity'],
        'wind': current_wind.get('speed', 0),
        'wind_direction': format_direction(current_wind.get('deg', 0)),
        'pressure': current_main['pressure'],
        'visibility': round(current_data.get('visibility', 0) / 1000, 1),
        'description': current_weather['description'],
        'weather_main': current_weather['main'],
        'icon': current_weather['icon'],
        'sunrise': current_data['sys'].get('sunrise', 0),
        'sunset': current_data['sys'].get('sunset', 0),
        'coord': {'lat': latitude, 'lon': longitude},
        'timezone': 'UTC',
        'is_night': current_weather.get('icon', '').endswith('n'),
        'hourly': hourly,
        'daily': daily,
        'alerts': [],
        'aqi_value': aqi_value,
        'aqi_label': aqi_label,
        'aqi_color': aqi_color,
    }


# ---------------------------------------------------------------------------
# Open-Meteo path — completely free, no API key needed
# Auto-used when API_KEY is absent OR as silent fallback on OWM errors
# ---------------------------------------------------------------------------

def get_weather_openmeteo(location_query, lat, lon, city):
    try:
        if lat is None or lon is None:
            geocode_url = (
                f'https://nominatim.openstreetmap.org/search'
                f'?q={city}&format=json&limit=1'
            )
            geocode_response = requests.get(
                geocode_url,
                timeout=10,
                headers={'User-Agent': 'SunShineWeatherApp/1.0'},
            )
            geocode_data = geocode_response.json()
            if not geocode_data:
                return JsonResponse({'success': False, 'message': f'City "{city}" not found.'})
            lat = float(geocode_data[0]['lat'])
            lon = float(geocode_data[0]['lon'])
            resolved_city = geocode_data[0].get('display_name', city).split(',')[0]
        else:
            resolved_city = city or location_query

        weather_url = (
            f'https://api.open-meteo.com/v1/forecast'
            f'?latitude={lat}&longitude={lon}'
            f'&current=temperature_2m,relative_humidity_2m,apparent_temperature,'
            f'precipitation,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,visibility'
            f'&hourly=temperature_2m,weather_code,precipitation_probability'
            f'&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset'
            f'&timezone=auto'
        )
        weather_response = requests.get(weather_url, timeout=10)
        if weather_response.status_code != 200:
            return JsonResponse({'success': False, 'message': 'Unable to fetch weather data.'})

        return JsonResponse(transform_openmeteo(weather_response.json(), lat, lon, resolved_city))

    except (requests.RequestException, ValueError, KeyError) as exc:
        return JsonResponse({'success': False, 'message': f'Error fetching weather data: {exc}'})


def transform_openmeteo(data, lat, lon, city):
    current = data['current']
    hourly = data['hourly']
    daily = data['daily']

    weather_codes = {
        0:  {'desc': 'Clear sky',                     'icon': '01d'},
        1:  {'desc': 'Mainly clear',                  'icon': '02d'},
        2:  {'desc': 'Partly cloudy',                 'icon': '03d'},
        3:  {'desc': 'Overcast',                      'icon': '04d'},
        45: {'desc': 'Fog',                           'icon': '50d'},
        48: {'desc': 'Depositing rime fog',           'icon': '50d'},
        51: {'desc': 'Light drizzle',                 'icon': '09d'},
        53: {'desc': 'Moderate drizzle',              'icon': '09d'},
        55: {'desc': 'Dense drizzle',                 'icon': '09d'},
        61: {'desc': 'Slight rain',                   'icon': '10d'},
        63: {'desc': 'Moderate rain',                 'icon': '10d'},
        65: {'desc': 'Heavy rain',                    'icon': '10d'},
        71: {'desc': 'Slight snow',                   'icon': '13d'},
        73: {'desc': 'Moderate snow',                 'icon': '13d'},
        75: {'desc': 'Heavy snow',                    'icon': '13d'},
        95: {'desc': 'Thunderstorm',                  'icon': '11d'},
        96: {'desc': 'Thunderstorm with slight hail', 'icon': '11d'},
        99: {'desc': 'Thunderstorm with heavy hail',  'icon': '11d'},
    }

    current_weather = weather_codes.get(current['weather_code'], {'desc': 'Unknown', 'icon': '01d'})

    hourly_list = []
    for i in range(min(24, len(hourly['time']))):
        dt = int(datetime.datetime.fromisoformat(hourly['time'][i]).timestamp())
        w = weather_codes.get(hourly['weather_code'][i], {'desc': 'Unknown', 'icon': '01d'})
        hourly_list.append({
            'dt': dt,
            'temp': round(hourly['temperature_2m'][i]),
            'icon': w['icon'],
            'description': w['desc'],
        })

    daily_list = []
    for i in range(min(7, len(daily['time']))):
        dt = int(datetime.datetime.fromisoformat(daily['time'][i]).timestamp())
        w = weather_codes.get(daily['weather_code'][i], {'desc': 'Unknown', 'icon': '01d'})
        daily_list.append({
            'dt': dt,
            'temp_min': round(daily['temperature_2m_min'][i]),
            'temp_max': round(daily['temperature_2m_max'][i]),
            'icon': w['icon'],
            'description': w['desc'],
        })

    sunrise = int(datetime.datetime.fromisoformat(daily['sunrise'][0]).timestamp())
    sunset = int(datetime.datetime.fromisoformat(daily['sunset'][0]).timestamp())

    return {
        'success': True,
        'city': city,
        'country': '',
        'temp': round(current['temperature_2m']),
        'feels_like': round(current['apparent_temperature']),
        'humidity': current['relative_humidity_2m'],
        'wind': round(current['wind_speed_10m'], 1),
        'wind_direction': format_direction(current['wind_direction_10m']),
        'pressure': round(current['pressure_msl']),
        'visibility': round(current['visibility'] / 1000, 1),
        'description': current_weather['desc'],
        'weather_main': current_weather['desc'],
        'icon': current_weather['icon'],
        'sunrise': sunrise,
        'sunset': sunset,
        'coord': {'lat': lat, 'lon': lon},
        'timezone': data['timezone'],
        'is_night': False,
        'hourly': hourly_list,
        'daily': daily_list,
        'alerts': [],
        'aqi_value': None,
        'aqi_label': 'Unavailable',
        'aqi_color': '#64748b',
    }