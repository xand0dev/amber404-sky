# AMBER Sky — flight-readiness weather for drone crews over Ukraine

**AMBER Sky answers one question before every drone flight in Ukraine: can we fly here, now, at this altitude, and will the battery bring the drone back?**

Open the map, tap a point, pick a drone class, and in about 30 seconds you see wind speed and direction from 10 to 1000 m, cloud base, gusts and icing, plus a clear **GO / CAUTION / NO-GO** verdict with reasons, for every hour of the next 48 hours. It is built on EU space data: Copernicus (DEM, ERA5, Sentinel-2) and Galileo.

![live wind map of Ukraine at 300 m, verdict panel on the right, 48-hour timeline below](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/01-wind-map.jpg)

---

## The problem

Drones fly over Ukraine every day. Rescuers inspect damage and search for people, deminers survey fields, and farmers spray crops. Before each flight the crew has to decide three things: whether to fly, at what altitude, and whether the battery will last the way back.

Today they stitch tools together:

- **Windy** gives a beautiful map, but no verdict for a specific drone.
- **UAV Forecast** gives a verdict, but for one point, with no map. Often five people share one subscription.

Wind changes sharply with height. A breeze that is fine at 10 m can ground a heavy multicopter at 120 m.

**Where our requirements come from.** On 26 November we interviewed an experienced drone operator. Operators look at wind by altitude: the "small sky" up to about 90 m and the layers up to 500 m. They also check the dew point, which tells them where the clouds start. They want this for any point on the map, and they want to save and share it.

## Who it is for

One engine serves several markets:

- **Emergency services (DSNS) and demining teams.** They fly in disrupted areas with poor connectivity, so the core works offline.
- **Agricultural drone operators** working in the field.
- **Defence crews** flying FPV, heavy multicopters and fixed-wing VTOL drones.

Weather is dual-use. The product shows weather and flight readiness only: no targets, no tracking, no front line.

## What it does

### 1. The verdict, in plain words

Tap any point. You get GO / CAUTION / NO-GO with up to four reasons, explained in plain language for the chosen drone and altitude. You also see the next flight window of at least 2 GO hours.

![point panel with the verdict, reason chips and a 12-hour wind chart against the drone's limit](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/02-verdict.jpg)

### 2. A live weather map at any altitude

Particles flow with the wind at the chosen altitude, and colour shows speed. You can switch layers: wind, **Can fly** verdict, gusts, cloud base, icing, temperature and visibility. A 48-hour timeline with play lets you watch a front pass and see when the window opens.

!["Can fly" layer: green / amber / red across Ukraine for the chosen drone](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/03-can-fly.jpg)

![cloud base layer](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/04-cloud-base.jpg)

### 3. Maps that work offline, and privacy by design

- **Offline basemaps: Relief and Satellite.** The Satellite view loads four static image sections at about 290 m per pixel. They are the same for everyone and stay available offline once cached.
- **Online basemaps** ("Streets" from OpenStreetMap and "Satellite 10 m" from EOX Sentinel-2 cloudless) load only if the user chooses them. The menu warns that the map server sees which area you view. This choice is not saved, so a restart returns to an offline basemap.
- **"My location"** centres the map on the phone's position. The app never sends GPS anywhere.

![basemap menu with the privacy warning for online maps](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/05-basemap-menu.jpg)

![Sentinel-2 satellite basemap with the flight range and route around Kyiv](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/06-satellite-zoom.jpg)

### 4. Wind by altitude: the data operators asked for

- **Wind profile** with the drone's working band and wind shear.
- **Altitudes × hours** table for 24 hours.
- **Weather by hour** table: wind at 10 / 80 / 120 m, gusts, temperature, precipitation, visibility, icing, Kp and Galileo.
- **Terrain height** from Copernicus DEM, with a mountain warning.

![wind profile from 10 to 500 m, drone working band and wind limit](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/07-wind-profile.jpg)

![altitudes × hours table, coloured by verdict](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/08-altitudes-hours.jpg)

![weather by hour, including Kp and Galileo PDOP](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/09-weather-hours.jpg)

### 5. Flight range and route: will the battery bring it back?

- **Flight range.** From a launch point, it shows the area the drone can reach and still return from in the current wind.
- **A to B route.** It shows the headwind and crosswind profile, the time there and back, and the best altitude.
- **Flight time.** It accounts for cold and payload, and keeps a 20% reserve.

This targets the main risk operators named: flying back against the wind on a drained battery.

![out-and-back flight range in the current wind](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/10-flight-zone-panel.jpg)

![the same range on the map](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/11-flight-zone-map.jpg)

![route A → B drawn on the map](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/12-route-map.jpg)

![route result. 21.8 km against the wind is NO-GO for a heavy multirotor: 49 min out versus 14 min of usable battery](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/13-route-panel.jpg)

### 6. Seven drone classes, or your own

The seven classes are FPV 7″ and 10″, recon quadcopter, heavy multicopter, electric and fuel fixed wing, and agro drone. With **"My drone"** you enter mass, payload, and battery or fuel yourself. The data stays in the browser only.

!["Set up my drone" form](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/14-my-drone.jpg)

### 7. Space data in every decision

- **Galileo.** For every point the verdict shows the number of visible Galileo satellites above 10° and the Galileo-only PDOP. It also shows the geomagnetic Kp index.
- **Copernicus ERA5 climate.** For the nearest of 5 cities and the chosen drone, it shows the share of flyable hours in each month of 2025.

![ERA5 climate: "In November, 89% of hours are flyable" for the chosen drone in Kyiv](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/15-climate.jpg)

### 8. Built for the phone in the field

![phone view: verdict bar, map, layers and timeline](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/16-phone.jpg)

![phone view: point panel](https://raw.githubusercontent.com/xand0dev/amber404-sky/fb8a0132b3985a98789b72311fd5856a9c363971/docs/pitch/images/17-phone-panel.jpg)

## First feedback

On 28 November one operator filled in an anonymous survey. This is one answer, not statistics.

- **Useful:** the operator rated the flight range useful. The main risk they named, flying back against the wind on a drained battery, is exactly what the range and route compute.
- **Not clear:** the operator found the verdict unclear and gave trust 1 of 5. The same day we added a plain-language explanation under every verdict.

## EU space data used

- **Copernicus DEM GLO-90:** terrain height and mountain warning.
- **Copernicus ERA5** (via Open-Meteo archive): 2025 flyable-hours climate.
- **Copernicus Sentinel-2 cloudless** (EOX): satellite basemaps.
- **Galileo** (CelesTrak orbital data): visible satellites and Galileo-only PDOP.

Other sources: Open-Meteo forecast (wind by altitude, clouds, gusts, icing) and the NOAA SWPC Kp forecast.
