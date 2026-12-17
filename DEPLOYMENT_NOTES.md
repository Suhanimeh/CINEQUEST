# CineQuest – Deployment Issues and Resolutions

During the development and deployment of CineQuest, I encountered several frontend and geospatial integration issues. I investigated each issue, identified its cause, and applied fixes to ensure the application worked correctly.

## 1. Research Dossiers and Cinema Explorer pages displayed incorrectly

**Problem:**  
The Research Dossiers (`/research-dossiers`) and Cinema Explorer (`/film-explorer`) pages did not display their UI correctly. Their styling was missing or appeared broken, even though the page content and functionality were present.

**Cause:**  
Some CSS section headings contained malformed comment syntax. The opening CSS comment marker (`/*`) was missing, causing the browser to interpret the following stylesheet content incorrectly.

**Resolution:**  
I corrected the malformed CSS comments in `dossiers.css` and `film-explorer.css`. I then checked the stylesheets for remaining instances of the issue and refreshed the pages to verify that the layouts and styling were restored.

## 2. External map tile provider restrictions

**Problem:**  
The Global Cinema Explorer displayed its location markers and location information, but the actual map background was missing. During testing, the original CARTO tile provider also presented an API-related watermark.

**Cause:**  
The map depended on an external tile provider. The original tile source had access-related limitations, and the application's Content Security Policy (CSP) did not initially allow images from the replacement Esri tile domain.

**Resolution:**  
I changed the map tile provider to Esri World Street Map. I also updated the Helmet Content Security Policy configuration in `server.js` to allow the required Esri tile domain (`https://server.arcgisonline.com`) under `img-src`. I adjusted the relevant style policy for Leaflet as well.

After these changes, I restarted the server and refreshed the page. The map background and location markers displayed correctly.

## 3. Geospatial map integration and external resource compatibility

**Problem:**  
Integrating the geospatial functionality required the application to work with external map resources while maintaining its security restrictions. The map could retrieve location data, but displaying the map tiles required additional configuration.

**Resolution:**  
I kept the geospatial data and map rendering responsibilities separate. MongoDB stores the filming locations as GeoJSON points, while Leaflet displays the locations on the map. I configured the required external tile domain in the application's security policy and used Esri World Street Map as the tile source.

I verified that the location markers and map background worked together after the configuration changes.

## Outcome

These troubleshooting steps helped restore the affected page layouts and resolve the map display and external-resource integration issues. The final application successfully displayed the Research Dossiers page, the Global Cinema Explorer map, and its geospatial location markers.
