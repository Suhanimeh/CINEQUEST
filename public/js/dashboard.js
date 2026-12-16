
document.addEventListener("DOMContentLoaded", function () {

    console.log("Dashboard JavaScript loaded");

    const userElement = document.getElementById("loggedInUser");
    const logoutButton = document.getElementById("logoutButton");
    const featuredMovies = document.getElementById("featuredMovies");

    // LOGOUT
    if (logoutButton) {
        logoutButton.addEventListener("click", async function () {
            console.log("Logout button clicked");

            try {
                await fetch("/api/auth/logout", {
                    method: "POST"
                });
            } catch (error) {
                console.error("Logout request error:", error);
            }

            localStorage.removeItem("token");
            localStorage.removeItem("user");

            window.location.replace("/login");
        });
    }

    // LOAD USER
    async function loadUser() {
        const token = localStorage.getItem("token");

        if (!token) {
            window.location.replace("/login");
            return;
        }

        try {
            const response = await fetch("/api/auth/me", {
                headers: {
                    Authorization: "Bearer " + token
                }
            });

            const result = await response.json();

            if (!response.ok) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.replace("/login");
                return;
            }

            const user = result.user || result.data || result;

            if (userElement) {
                userElement.textContent =
                    user.name || user.username || user.email || "User";
            }

        } catch (error) {
            console.error("User loading error:", error);

            if (userElement) {
                userElement.textContent = "Unable to load user";
            }
        }
    }

    // LOAD FEATURED FILMS
    async function loadFeaturedMovies() {

        if (!featuredMovies) return;

        try {
            const response = await fetch("/api/resources?limit=100");

            if (!response.ok) {
                throw new Error("Could not retrieve movies");
            }

            const result = await response.json();

            const movies = result.data || [];

            const verifiedMovies = movies.filter(movie =>
                movie.imageSource === "The Movie Database (TMDB)" &&
                typeof movie.imageUrl === "string" &&
                movie.imageUrl.startsWith(
                    "https://image.tmdb.org/t/p/"
                )
            );

            if (verifiedMovies.length === 0) {
                featuredMovies.innerHTML = `
                    <p class="featured-loading">
                        No verified movie posters are available yet.
                    </p>
                `;
                return;
            }

            featuredMovies.innerHTML = "";

            verifiedMovies.slice(0, 8).forEach(movie => {

                const card = document.createElement("article");
                card.className = "featured-movie-card";

                const image = document.createElement("img");
                image.className = "featured-movie-poster";
                image.src = movie.imageUrl;
                image.alt = movie.imageAlt || `Poster for ${movie.title}`;
                image.loading = "lazy";

                image.onerror = function () {
                    card.remove();
                };

                const details = document.createElement("div");
                details.className = "featured-movie-details";

                const title = document.createElement("h3");
                title.textContent = movie.title;

                const director = document.createElement("p");
                director.textContent =
                    movie.director || "Director information unavailable";

                const metadata = document.createElement("div");
                metadata.className = "featured-movie-meta";

                const year = document.createElement("span");
                year.textContent = movie.year || "Year unavailable";

                const rating = document.createElement("span");
                rating.textContent =
                    movie.rating !== undefined && movie.rating !== null
                        ? `★ ${movie.rating}`
                        : "Not rated";

                metadata.appendChild(year);
                metadata.appendChild(rating);

                details.appendChild(title);
                details.appendChild(director);
                details.appendChild(metadata);

                card.appendChild(image);
                card.appendChild(details);

                featuredMovies.appendChild(card);
            });

        } catch (error) {
            console.error("Featured movies error:", error);

            featuredMovies.innerHTML = `
                <p class="featured-loading">
                    Unable to load featured films. Please try again later.
                </p>
            `;
        }
    }

    loadUser();
    loadFeaturedMovies();

});
