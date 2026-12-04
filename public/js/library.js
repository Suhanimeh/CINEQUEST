
const API_URL = "/api/resources";
const MOVIES_PER_PAGE = 12;

let currentPage = 1;
let totalPages = 1;
let searchTerm = "";

const movieGrid = document.getElementById("movieGrid");
const movieCount = document.getElementById("movieCount");
const loadingMessage = document.getElementById("loadingMessage");
const emptyMessage = document.getElementById("emptyMessage");
const errorMessage = document.getElementById("errorMessage");

const searchInput = document.getElementById("searchInput");
const genreFilter = document.getElementById("genreFilter");
const yearFilter = document.getElementById("yearFilter");
const sortBy = document.getElementById("sortBy");
const sortOrder = document.getElementById("sortOrder");

const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
const pageInfo = document.getElementById("pageInfo");

async function loadMovies() {
    loadingMessage.hidden = false;
    emptyMessage.hidden = true;
    errorMessage.hidden = true;
    movieGrid.replaceChildren();

    try {
        const params = new URLSearchParams({
            page: currentPage,
            limit: MOVIES_PER_PAGE,
            sortBy: sortBy.value,
            order: sortOrder.value
        });

        if (genreFilter.value.trim()) {
            params.append("genre", genreFilter.value.trim());
        }

        if (yearFilter.value.trim()) {
            params.append("year", yearFilter.value.trim());
        }

        const response = await fetch(`${API_URL}?${params}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load movies.");
        }

        totalPages = Math.max(result.totalPages, 1);

        movieCount.textContent =
            `${result.totalMovies} movie(s) in your collection`;

        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;

        previousButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= totalPages;

        const movies = result.data.filter(movie => {
            const title = (movie.title || "").toLowerCase();
            const director = (movie.director || "").toLowerCase();

            return (
                title.includes(searchTerm) ||
                director.includes(searchTerm)
            );
        });

        if (movies.length === 0) {
            emptyMessage.hidden = false;
            return;
        }

        movies.forEach(movie => {
            createMovieCard(movie);
        });

    } catch (error) {
        errorMessage.textContent = error.message;
        errorMessage.hidden = false;
        movieCount.textContent = "Unable to load collection";
    } finally {
        loadingMessage.hidden = true;
    }
}

function createMovieCard(movie) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const poster = document.createElement("div");
    poster.className = "movie-poster";

    if (movie.imageUrl) {
        const image = document.createElement("img");
        image.src = movie.imageUrl;
        image.alt = movie.imageAlt || `${movie.title} poster`;
        image.loading = "lazy";

        image.addEventListener("error", () => {
            image.remove();
            poster.textContent = "CINEQUEST";
            poster.classList.add("poster-placeholder");
        });

        poster.appendChild(image);
    } else {
        poster.textContent = "CINEQUEST";
        poster.classList.add("poster-placeholder");
    }

    const details = document.createElement("div");
    details.className = "movie-details";

    const title = document.createElement("h3");
    title.textContent = movie.title || "Untitled Movie";

    const genre = document.createElement("p");
    genre.className = "movie-genre";
    genre.textContent = movie.genre || "Genre not specified";

    const metadata = document.createElement("div");
    metadata.className = "movie-metadata";

    const year = document.createElement("span");
    year.textContent = movie.year || "Year unavailable";

    const rating = document.createElement("span");
    rating.textContent = movie.rating != null
        ? `★ ${movie.rating}`
        : "Not rated";

    metadata.append(year, rating);

    const director = document.createElement("p");
    director.className = "movie-director";
    director.textContent = movie.director
        ? `Directed by ${movie.director}`
        : "Director not listed";

    const button = document.createElement("a");
    button.className = "details-button";
    button.href = `/movies/${encodeURIComponent(movie.id)}`;
    button.textContent = "View Movie Details →";

    details.append(title, genre, metadata, director, button);
    card.append(poster, details);

    movieGrid.appendChild(card);
}

document.getElementById("filterButton").addEventListener("click", () => {
    currentPage = 1;
    loadMovies();
});

document.getElementById("resetButton").addEventListener("click", () => {
    searchInput.value = "";
    genreFilter.value = "";
    yearFilter.value = "";
    sortBy.value = "title";
    sortOrder.value = "asc";
    searchTerm = "";
    currentPage = 1;
    loadMovies();
});

let searchTimeout;

searchInput.addEventListener("input", () => {
    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        searchTerm = searchInput.value.trim().toLowerCase();
        currentPage = 1;
        loadMovies();
    }, 300);
});

previousButton.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        loadMovies();
    }
});

nextButton.addEventListener("click", () => {
    if (currentPage < totalPages) {
        currentPage++;
        loadMovies();
    }
});

loadMovies();
