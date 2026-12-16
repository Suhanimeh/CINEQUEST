
// CINEQUEST - GLOBAL CINEMA EXPLORER

// Initialize map
const map = L.map("cinemaMap").setView([25, 0], 2);

// Esri World Street Map tiles
L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    {
        attribution: "Tiles &copy; Esri",
        maxZoom: 19
    }
).addTo(map);

// Store map markers
let markers = [];

// LOAD FILMING LOCATIONS

async function loadLocations(city = "", country = "") {

    const resultsContainer = document.getElementById("locationResults");
    const countElement = document.getElementById("locationCount");

    resultsContainer.innerHTML =
        '<p class="empty-message">Loading locations...</p>';

    countElement.textContent = "Loading...";

    try {

        const params = new URLSearchParams();

        if (city.trim()) {
            params.append("city", city.trim());
        }

        if (country.trim()) {
            params.append("country", country.trim());
        }

        const response = await fetch(
            `/api/film-locations?${params.toString()}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load filming locations."
            );
        }

        const locations = result.data || [];

        displayLocations(locations);

    } catch (error) {

        console.error("Location loading error:", error);

        countElement.textContent = "Unavailable";

        resultsContainer.innerHTML =
            '<p class="error-message">Unable to load filming locations. Please try again.</p>';
    }
}

// DISPLAY LOCATIONS

function displayLocations(locations) {

    const resultsContainer = document.getElementById("locationResults");
    const countElement = document.getElementById("locationCount");

    // Remove old markers
    markers.forEach(marker => map.removeLayer(marker));

    markers = [];

    resultsContainer.innerHTML = "";

    countElement.textContent =
        `${locations.length} location${locations.length === 1 ? "" : "s"} found`;

    if (locations.length === 0) {

        resultsContainer.innerHTML =
            '<p class="empty-message">No filming locations found for this search.</p>';

        return;
    }

    const mapPoints = [];

    locations.forEach(location => {

        // GeoJSON coordinates: [longitude, latitude]
        const coordinates = location.coordinates.coordinates;

        const longitude = coordinates[0];
        const latitude = coordinates[1];

        mapPoints.push([latitude, longitude]);

        // Location type
        const locationType = location.locationLevel || "city";

        // Create map marker
        const marker = L.marker([latitude, longitude]).addTo(map);

        // Marker popup
        marker.bindPopup(`
            <div class="map-popup">
                <h3>${escapeHTML(location.locationName)}</h3>

                <p>
                    <strong>Movie:</strong>
                    ${escapeHTML(location.movie?.title || "Unknown movie")}
                </p>

                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(location.city)}
                </p>

                <p>
                    <strong>Location Type:</strong>
                    ${escapeHTML(locationType)}
                </p>

                <p>
                    <strong>Country:</strong>
                    ${escapeHTML(location.country)}
                </p>

                <p>
                    ${escapeHTML(location.description || "")}
                </p>
            </div>
        `);

        markers.push(marker);

        // CREATE LOCATION CARD

        const card = document.createElement("article");

        card.className = "location-card";

        card.innerHTML = `
            <div class="location-tag">FILMING LOCATION</div>

            <h3>${escapeHTML(location.locationName)}</h3>

            <p class="movie-name">
                <strong>Movie:</strong>
                ${escapeHTML(location.movie?.title || "Unknown movie")}
            </p>

            <p>
                <strong>Location:</strong>
                ${escapeHTML(location.city)}
            </p>

            <p>
                <strong>Location Type:</strong>
                ${escapeHTML(locationType)}
            </p>

            <p>
                <strong>Country:</strong>
                ${escapeHTML(location.country)}
            </p>

            <p>
                ${escapeHTML(location.description || "")}
            </p>
        `;

        // Click card to focus marker
        card.addEventListener("click", () => {

            map.setView([latitude, longitude], 8);

            marker.openPopup();

        });

        resultsContainer.appendChild(card);

    });

    // FIT MAP AROUND ALL LOCATIONS

    if (mapPoints.length === 1) {

        map.setView(mapPoints[0], 8);

    } else {

        map.fitBounds(mapPoints, {
            padding: [35, 35],
            maxZoom: 5
        });

    }
}

// HTML SECURITY

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[character]);

}

// SEARCH LOCATIONS

document.getElementById("searchLocations").addEventListener("click", () => {

    const city = document.getElementById("citySearch").value;
    const country = document.getElementById("countrySearch").value;

    loadLocations(city, country);

});

// RESET SEARCH

document.getElementById("resetLocations").addEventListener("click", () => {

    document.getElementById("citySearch").value = "";
    document.getElementById("countrySearch").value = "";

    loadLocations();

});

// INITIAL LOAD

loadLocations();
