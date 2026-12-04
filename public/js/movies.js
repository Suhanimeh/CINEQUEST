
// ==================================================
// CineQuest - Movie Management Frontend
// Connects the EJS page to the existing Movie API
// ==================================================

const API_URL = "/api/resources";
const MOVIES_PER_PAGE = 10;

let currentPage = 1;
let totalPages = 1;
let editingMovieId = null;

// Get HTML elements
const movieForm = document.getElementById("movieForm");
const movieTableBody = document.getElementById("movieTableBody");
const movieCount = document.getElementById("movieCount");
const loadingMessage = document.getElementById("loadingMessage");
const emptyMessage = document.getElementById("emptyMessage");

const formTitle = document.getElementById("formTitle");
const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");
const formMessage = document.getElementById("formMessage");

const movieIdInput = document.getElementById("movieId");
const titleInput = document.getElementById("title");
const genreInput = document.getElementById("genre");
const yearInput = document.getElementById("year");
const ratingInput = document.getElementById("rating");
const directorInput = document.getElementById("director");

const genreFilter = document.getElementById("genreFilter");
const yearFilter = document.getElementById("yearFilter");
const sortBy = document.getElementById("sortBy");
const sortOrder = document.getElementById("sortOrder");

const previousButton = document.getElementById("previousButton");
const nextButton = document.getElementById("nextButton");
const pageInfo = document.getElementById("pageInfo");

// Display a message on the form
function showMessage(message, type = "success") {
    formMessage.textContent = message;
    formMessage.className = `message ${type}`;
}

// Load movies from the existing API
async function loadMovies() {
    loadingMessage.hidden = false;
    emptyMessage.hidden = true;
    movieTableBody.replaceChildren();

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
            throw new Error(result.message || "Unable to load movies");
        }

        totalPages = Math.max(result.totalPages, 1);

        movieCount.textContent =
            `${result.totalMovies} movie(s)`;

        pageInfo.textContent =
            `Page ${currentPage} of ${totalPages}`;

        previousButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= totalPages;

        if (result.data.length === 0) {
            emptyMessage.hidden = false;
            return;
        }

        result.data.forEach(movie => {
            createMovieRow(movie);
        });

    } catch (error) {
        showMessage(error.message, "error");
        movieCount.textContent = "Unable to load movies";
        pageInfo.textContent = "Page unavailable";
    } finally {
        loadingMessage.hidden = true;
    }
}

// Create a movie table row
function createMovieRow(movie) {
    const row = document.createElement("tr");

    const values = [
        movie.id,
        movie.title,
        movie.genre || "N/A",
        movie.year || "N/A",
        movie.rating ?? "N/A",
        movie.director || "N/A"
    ];

    values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    const actionsCell = document.createElement("td");

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.className = "edit-button";
    editButton.type = "button";
    editButton.addEventListener("click", () => editMovie(movie));

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.addEventListener("click", () => deleteMovie(movie.id));

    actionsCell.append(editButton, deleteButton);
    row.appendChild(actionsCell);

    movieTableBody.appendChild(row);
}

// Add or update a movie
movieForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const movieId = Number(movieIdInput.value);
    const title = titleInput.value.trim();

    if (!Number.isInteger(movieId) || !title) {
        showMessage("Enter a valid movie ID and title.", "error");
        return;
    }

    const movieData = {
        id: movieId,
        title: title,
        genre: genreInput.value.trim(),
        director: directorInput.value.trim()
    };

    if (yearInput.value !== "") {
        movieData.year = Number(yearInput.value);
    }

    if (ratingInput.value !== "") {
        movieData.rating = Number(ratingInput.value);
    }

    if (
        (movieData.year !== undefined && !Number.isFinite(movieData.year)) ||
        (movieData.rating !== undefined && !Number.isFinite(movieData.rating))
    ) {
        showMessage("Year and rating must be valid numbers.", "error");
        return;
    }

    const isEditing = editingMovieId !== null;

    const requestUrl = isEditing
        ? `${API_URL}/${editingMovieId}`
        : API_URL;

    const method = isEditing ? "PUT" : "POST";

    try {
        const response = await fetch(requestUrl, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(movieData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not save movie");
        }

        showMessage(
            isEditing
                ? "Movie updated successfully!"
                : "Movie added successfully!"
        );

        resetForm();
        currentPage = 1;
        await loadMovies();

    } catch (error) {
        showMessage(error.message, "error");
    }
});

// Load a movie into the form for editing
function editMovie(movie) {
    editingMovieId = movie.id;

    movieIdInput.value = movie.id;
    movieIdInput.readOnly = true;

    titleInput.value = movie.title || "";
    genreInput.value = movie.genre || "";
    yearInput.value = movie.year ?? "";
    ratingInput.value = movie.rating ?? "";
    directorInput.value = movie.director || "";

    formTitle.textContent = "Edit Movie";
    submitButton.textContent = "Update Movie";
    cancelButton.hidden = false;

    showMessage(`Editing: ${movie.title}`, "info");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Delete a movie
async function deleteMovie(movieId) {
    const confirmed = window.confirm(
        "Are you sure you want to delete this movie?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${movieId}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not delete movie");
        }

        if (editingMovieId === movieId) {
            resetForm();
        }

        showMessage("Movie deleted successfully!");

        await loadMovies();

        // Go back one page if the current page becomes empty
        if (currentPage > totalPages) {
            currentPage = totalPages;
            await loadMovies();
        }

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// Reset the movie form
function resetForm() {
    movieForm.reset();

    editingMovieId = null;
    movieIdInput.readOnly = false;

    formTitle.textContent = "Add a New Movie";
    submitButton.textContent = "Add Movie";
    cancelButton.hidden = true;
}

// Cancel editing
cancelButton.addEventListener("click", () => {
    resetForm();
    showMessage("Edit cancelled.", "info");
});

// Apply filters
document.getElementById("filterButton").addEventListener("click", () => {
    currentPage = 1;
    loadMovies();
});

// Reset filters and sorting
document.getElementById("resetButton").addEventListener("click", () => {
    genreFilter.value = "";
    yearFilter.value = "";
    sortBy.value = "title";
    sortOrder.value = "asc";

    currentPage = 1;
    loadMovies();
});

// Previous page
previousButton.addEventListener("click", () => {
    if (currentPage > 1) {
        currentPage--;
        loadMovies();
    }
});

// Next page
nextButton.addEventListener("click", () => {
    if (currentPage < totalPages) {
        currentPage++;
        loadMovies();
    }
});

// Load movies when the page first opens
loadMovies();
