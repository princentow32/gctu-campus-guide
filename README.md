# GCTU Campus Guide

A phone-first campus guide for Ghana Communication Technology University in Tesano, Accra, with a photo tour and a 2D map view.

## Run

Serve the project folder over HTTP. From the project folder, run `py -m http.server 8765` and open `http://localhost:8765/`. No package installation or build step is required. An internet connection is needed for OpenStreetMap tiles and Google Maps directions. To open it on a phone, host the static folder on a reachable web server or open the computer's LAN address from the same Wi-Fi network.

## Features

- Browse photos of the Main Entrance, Entrance Sign, Campus Courtyard, and Block D.
- Switch between the photo tour and a 2D OpenStreetMap view centered on the GCTU campus area.
- Search campus places and view Block D at the coordinates supplied for its map pin.
- Move between views with the arrows, horizontal swipe, or left/right arrow keys.
- Open directions to the GCTU campus in Google Maps.
- Phone-first layout with a photo-focused collapsed view and expandable stop list.

## Campus data

The campus photos in `assets/` were provided for this project. Photo stops are individual views, not 360-degree panoramas or live navigation. Google Maps reports no Street View imagery at the campus coordinate. Block D uses coordinates supplied by the user; other facility pins and precise directions should be added only after their locations are verified.

Walk mode is not part of the current app. A 360-degree photo experience would require capturing panoramas at the entrance and each facility stop.
