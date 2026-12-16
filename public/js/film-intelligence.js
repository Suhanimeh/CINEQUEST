
document.addEventListener("DOMContentLoaded", function () {
    console.log("Film Intelligence dashboard loaded");

    // DOM ELEMENTS

    const elements = {
        totalMovies: document.getElementById("totalMovies"),
        averageRating: document.getElementById("averageRating"),
        highestRating: document.getElementById("highestRating"),
        releasePeriod: document.getElementById("releasePeriod"),

        yearFrom: document.getElementById("yearFrom"),
        yearTo: document.getElementById("yearTo"),
        genreFilter: document.getElementById("genreFilter"),
        directorFilter: document.getElementById("directorFilter"),
        minRating: document.getElementById("minRating"),
        maxRating: document.getElementById("maxRating"),

        applyFilters: document.getElementById("applyFilters"),
        resetFilters: document.getElementById("resetFilters"),
        refreshDashboard: document.getElementById("refreshDashboard"),

        movieSearch: document.getElementById("movieSearch"),
        sortBy: document.getElementById("sortBy"),
        sortOrder: document.getElementById("sortOrder"),
        pageSize: document.getElementById("pageSize"),

        movieTableBody: document.getElementById("movieTableBody"),
        movieCount: document.getElementById("movieCount"),
        exportCSV: document.getElementById("exportCSV"),

        previousPage: document.getElementById("previousPage"),
        nextPage: document.getElementById("nextPage"),
        pageInfo: document.getElementById("pageInfo"),

        dashboardMessage: document.getElementById("dashboardMessage"),
        lastUpdated: document.getElementById("lastUpdated")
    };

    const API_URL = "/api/analytics/dashboard";

    let currentPage = 1;
    let totalPages = 1;
    let genreChart = null;
    let yearChart = null;
    let directorChart = null;
    let ratingChart = null;
    let searchTimer = null;
    let isLoading = false;

    // AUTHENTICATION

    function getToken() {
        return localStorage.getItem("token");
    }

    function getAuthHeaders() {
        const token = getToken();

        if (!token) {
            throw new Error("Your login session was not found. Please sign in again.");
        }

        return {
            Authorization: `Bearer ${token}`
        };
    }

    // HELPERS

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    function formatNumber(value, decimals = 2) {
        if (value === null || value === undefined || !Number.isFinite(Number(value))) {
            return "N/A";
        }

        return Number(value).toFixed(decimals);
    }

    function capitalize(value) {
        return String(value || "")
            .replace(/\b\w/g, character => character.toUpperCase());
    }

    function getMovieGenres(movie) {
        if (Array.isArray(movie.genres) && movie.genres.length) {
            return movie.genres.join(", ");
        }

        return movie.genre || "Unknown";
    }

    function showMessage(message, isError = false) {
        elements.dashboardMessage.textContent = message;
        elements.dashboardMessage.classList.toggle("error", isError);
    }

    function updateLastUpdated() {
        elements.lastUpdated.textContent =
            "Last updated: " + new Date().toLocaleTimeString();
    }

    function setLoading(loading) {
        isLoading = loading;

        elements.refreshDashboard.disabled = loading;
        elements.applyFilters.disabled = loading;

        elements.refreshDashboard.textContent =
            loading ? "Refreshing..." : "Refresh Data";
    }

    // FILTERS

    function getFilters() {
        return {
            yearFrom: elements.yearFrom.value.trim(),
            yearTo: elements.yearTo.value.trim(),
            genre: elements.genreFilter.value,
            director: elements.directorFilter.value,
            minRating: elements.minRating.value.trim(),
            maxRating: elements.maxRating.value.trim(),
            search: elements.movieSearch.value.trim()
        };
    }

    function validateFilters() {
        const filters = getFilters();

        if (
            filters.yearFrom &&
            filters.yearTo &&
            Number(filters.yearFrom) > Number(filters.yearTo)
        ) {
            showMessage("Year From cannot be greater than Year To.", true);
            return false;
        }

        if (
            filters.minRating &&
            filters.maxRating &&
            Number(filters.minRating) > Number(filters.maxRating)
        ) {
            showMessage("Minimum rating cannot be greater than maximum rating.", true);
            return false;
        }

        if (
            filters.minRating &&
            (Number(filters.minRating) < 0 || Number(filters.minRating) > 10)
        ) {
            showMessage("Minimum rating must be between 0 and 10.", true);
            return false;
        }

        if (
            filters.maxRating &&
            (Number(filters.maxRating) < 0 || Number(filters.maxRating) > 10)
        ) {
            showMessage("Maximum rating must be between 0 and 10.", true);
            return false;
        }

        return true;
    }

    function buildQuery(page = currentPage, limit = Number(elements.pageSize.value)) {
        const filters = getFilters();
        const params = new URLSearchParams();

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== "") {
                params.set(key, value);
            }
        });

        params.set("page", page);
        params.set("limit", limit);
        params.set("sortBy", elements.sortBy.value);
        params.set("order", elements.sortOrder.value);

        return params.toString();
    }

    function populateSelect(select, values, defaultLabel, useLowercase = false) {
        const previousValue = select.value;

        select.innerHTML = "";

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = defaultLabel;
        select.appendChild(defaultOption);

        values.forEach(value => {
            const option = document.createElement("option");

            option.value = useLowercase
                ? String(value).toLowerCase()
                : value;

            option.textContent = value;
            select.appendChild(option);
        });

        if ([...select.options].some(option => option.value === previousValue)) {
            select.value = previousValue;
        }
    }

    function populateFilters(filters) {
        populateSelect(
            elements.genreFilter,
            filters.genres || [],
            "All Genres",
            true
        );

        populateSelect(
            elements.directorFilter,
            filters.directors || [],
            "All Directors"
        );
    }

    // API REQUEST

    async function fetchDashboard(page = currentPage, limit) {
        const query = buildQuery(
            page,
            limit || Number(elements.pageSize.value)
        );

        const response = await fetch(`${API_URL}?${query}`, {
            method: "GET",
            headers: getAuthHeaders()
        });

        if (response.status === 401) {
            throw new Error("Your session has expired. Please sign in again.");
        }

        if (!response.ok) {
            throw new Error("Unable to retrieve dashboard analytics.");
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || "Dashboard request failed.");
        }

        return result.data;
    }

    // LOAD DASHBOARD

    async function loadDashboard(options = {}) {
        if (isLoading) return;

        if (!validateFilters()) return;

        setLoading(true);

        try {
            const data = await fetchDashboard(currentPage);

            populateFilters(data.filters || {});

            displayOverview(data.summary);
            displayGenreChart(data.genres);
            displayYearChart(data.years);
            displayDirectorChart(data.directors);
            displayRatingChart(data.ratings);

            displayMovies(data.movies, data.pagination);

            currentPage = data.pagination.currentPage;
            totalPages = Math.max(1, data.pagination.totalPages);

            updateLastUpdated();

            showMessage(
                options.automatic
                    ? "Dashboard automatically refreshed from MongoDB."
                    : "Analytics successfully loaded from MongoDB."
            );

            console.log("Film Intelligence dashboard updated.");

        } catch (error) {
            console.error("Film Intelligence error:", error);

            showMessage(error.message, true);

            if (error.message.includes("sign in again")) {
                elements.movieTableBody.innerHTML = `
                    <tr><td colspan="6">Please sign in again to access analytics.</td></tr>
                `;
            } else {
                elements.movieTableBody.innerHTML = `
                    <tr><td colspan="6">Unable to load movie data.</td></tr>
                `;
            }

        } finally {
            setLoading(false);
        }
    }

    // KPI SUMMARY

    function displayOverview(data) {
        elements.totalMovies.textContent = data.totalMovies ?? 0;

        elements.averageRating.textContent =
            formatNumber(data.averageRating);

        elements.highestRating.textContent =
            formatNumber(data.highestRating);

        if (data.earliestYear && data.latestYear) {
            elements.releasePeriod.textContent =
                `${data.earliestYear} – ${data.latestYear}`;
        } else {
            elements.releasePeriod.textContent = "N/A";
        }
    }

    // CHART COMMON OPTIONS

    const chartTextColor = "#c9c9d0";
    const chartGridColor = "#30313a";

    function commonChartOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: chartTextColor,
                        padding: 15,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    backgroundColor: "#17181f",
                    titleColor: "#e6bd69",
                    bodyColor: "#eeeeef",
                    borderColor: "#4a4b55",
                    borderWidth: 1
                }
            }
        };
    }

    function destroyChart(chart) {
        if (chart) {
            chart.destroy();
        }
    }

    // GENRE CHART

    function displayGenreChart(genres) {
        const canvas = document.getElementById("genreChart");

        destroyChart(genreChart);

        genreChart = new Chart(canvas, {
            type: "doughnut",

            data: {
                labels: (genres || []).map(item => capitalize(item.genre)),

                datasets: [{
                    label: "Movies",
                    data: (genres || []).map(item => item.count),

                    backgroundColor: [
                        "#d8ad5d", "#8c6a3f", "#b48b58", "#65758b",
                        "#987d9c", "#668c80", "#b56d62", "#777985",
                        "#c5a46c", "#536b82", "#a28b6b", "#7d8497"
                    ],

                    borderColor: "#1a1b23",
                    borderWidth: 3,
                    hoverOffset: 10
                }]
            },

            options: {
                ...commonChartOptions(),

                onClick: (event, activeElements) => {
                    if (!activeElements.length) return;

                    const index = activeElements[0].index;
                    const selectedGenre = genres[index].genre;

                    elements.genreFilter.value = selectedGenre.toLowerCase();
                    currentPage = 1;
                    loadDashboard();
                }
            }
        });
    }

    // YEAR CHART

    function displayYearChart(years) {
        const canvas = document.getElementById("yearChart");

        destroyChart(yearChart);

        yearChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: (years || []).map(item => item.year),

                datasets: [{
                    label: "Number of Movies",
                    data: (years || []).map(item => item.movieCount),
                    backgroundColor: "#d8ad5d",
                    hoverBackgroundColor: "#edca82",
                    borderRadius: 6,
                    maxBarThickness: 35
                }]
            },

            options: {
                ...commonChartOptions(),

                onClick: (event, activeElements) => {
                    if (!activeElements.length) return;

                    const index = activeElements[0].index;
                    const selectedYear = years[index].year;

                    elements.yearFrom.value = selectedYear;
                    elements.yearTo.value = selectedYear;

                    currentPage = 1;
                    loadDashboard();
                },

                scales: {
                    x: {
                        ticks: { color: "#a8a8b2" },
                        grid: { display: false }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: "#a8a8b2",
                            precision: 0
                        },
                        grid: { color: chartGridColor }
                    }
                }
            }
        });
    }

    // DIRECTOR CHART

    function displayDirectorChart(directors) {
        const canvas = document.getElementById("directorChart");

        destroyChart(directorChart);

        const items = directors || [];

        directorChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: items.map(item => item.director),

                datasets: [{
                    label: "Movies Directed",
                    data: items.map(item => item.movieCount),
                    backgroundColor: "#8c6a3f",
                    hoverBackgroundColor: "#d8ad5d",
                    borderRadius: 5
                }]
            },

            options: {
                ...commonChartOptions(),

                indexAxis: "y",

                onClick: (event, activeElements) => {
                    if (!activeElements.length) return;

                    const index = activeElements[0].index;
                    elements.directorFilter.value = items[index].director;

                    currentPage = 1;
                    loadDashboard();
                },

                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            color: "#a8a8b2",
                            precision: 0
                        },
                        grid: { color: chartGridColor }
                    },

                    y: {
                        ticks: { color: "#c9c9d0" },
                        grid: { display: false }
                    }
                }
            }
        });
    }

    // RATING DISTRIBUTION CHART

    function displayRatingChart(ratings) {
        const canvas = document.getElementById("ratingChart");

        destroyChart(ratingChart);

        const items = ratings || [];

        ratingChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: items.map(item => item.range),

                datasets: [{
                    label: "Number of Movies",
                    data: items.map(item => item.count),

                    backgroundColor: [
                        "#777985",
                        "#65758b",
                        "#668c80",
                        "#b48b58",
                        "#d8ad5d"
                    ],

                    borderRadius: 6
                }]
            },

            options: {
                ...commonChartOptions(),

                onClick: (event, activeElements) => {
                    if (!activeElements.length) return;

                    const index = activeElements[0].index;
                    const range = items[index].range;

                    const ranges = {
                        "0–2": [0, 1.99],
                        "2–4": [2, 3.99],
                        "4–6": [4, 5.99],
                        "6–8": [6, 7.99],
                        "8–10": [8, 10]
                    };

                    if (!ranges[range]) return;

                    elements.minRating.value = ranges[range][0];
                    elements.maxRating.value = ranges[range][1];

                    currentPage = 1;
                    loadDashboard();
                },

                scales: {
                    x: {
                        ticks: { color: "#c9c9d0" },
                        grid: { display: false }
                    },

                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: "#a8a8b2",
                            precision: 0
                        },
                        grid: { color: chartGridColor }
                    }
                }
            }
        });
    }

    // MOVIE TABLE

    function displayMovies(movies, pagination) {
        const results = movies || [];

        if (!results.length) {
            elements.movieTableBody.innerHTML = `
                <tr>
                    <td colspan="6">No movies match your selected filters.</td>
                </tr>
            `;
        } else {
            const startingRank =
                ((pagination.currentPage - 1) * pagination.pageSize) + 1;

            elements.movieTableBody.innerHTML = results.map((movie, index) => {
                const title = escapeHTML(movie.title || "Unknown");
                const director = escapeHTML(movie.director || "Unknown");
                const genre = escapeHTML(getMovieGenres(movie));
                const year = movie.year ?? "N/A";
                const rating = formatNumber(movie.rating);

                return `
                    <tr>
                        <td>${startingRank + index}</td>
                        <td><strong>${title}</strong></td>
                        <td>${escapeHTML(year)}</td>
                        <td>${director}</td>
                        <td>${genre}</td>
                        <td>${rating}</td>
                    </tr>
                `;
            }).join("");
        }

        elements.movieCount.textContent =
            `${pagination.totalMovies} matching movies`;

        elements.pageInfo.textContent =
            `Page ${pagination.currentPage} of ${Math.max(1, pagination.totalPages)}`;

        elements.previousPage.disabled =
            pagination.currentPage <= 1;

        elements.nextPage.disabled =
            pagination.currentPage >= pagination.totalPages ||
            pagination.totalMovies === 0;
    }

    // CSV EXPORT

    function csvEscape(value) {
        const text = String(value ?? "");
        return `"${text.replace(/"/g, '""')}"`;
    }

    async function exportCSV() {
        try {
            elements.exportCSV.disabled = true;
            elements.exportCSV.textContent = "Preparing CSV...";

            if (!validateFilters()) return;

            // Fetch up to 5,000 filtered records for export.
            const data = await fetchDashboard(1, 5000);
            const movies = data.movies || [];

            if (!movies.length) {
                showMessage("There are no movies available to export.", true);
                return;
            }

            const headers = [
                "Title",
                "Year",
                "Director",
                "Genre",
                "Rating"
            ];

            const rows = movies.map(movie => [
                movie.title,
                movie.year,
                movie.director,
                getMovieGenres(movie),
                movie.rating
            ]);

            const csvContent = [
                headers.map(csvEscape).join(","),
                ...rows.map(row => row.map(csvEscape).join(","))
            ].join("\n");

            const blob = new Blob(
                ["\uFEFF" + csvContent],
                { type: "text/csv;charset=utf-8;" }
            );

            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = "cinequest-filtered-movies.csv";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);

            showMessage(
                `CSV export completed: ${movies.length} movies exported.`
            );

        } catch (error) {
            console.error("CSV export error:", error);
            showMessage(error.message || "CSV export failed.", true);

        } finally {
            elements.exportCSV.disabled = false;
            elements.exportCSV.textContent = "Export CSV";
        }
    }

    // EVENT LISTENERS

    elements.applyFilters.addEventListener("click", function () {
        currentPage = 1;
        loadDashboard();
    });

    elements.resetFilters.addEventListener("click", function () {
        elements.yearFrom.value = "";
        elements.yearTo.value = "";
        elements.genreFilter.value = "";
        elements.directorFilter.value = "";
        elements.minRating.value = "";
        elements.maxRating.value = "";
        elements.movieSearch.value = "";

        elements.sortBy.value = "rating";
        elements.sortOrder.value = "desc";
        elements.pageSize.value = "10";

        currentPage = 1;
        loadDashboard();
    });

    elements.refreshDashboard.addEventListener("click", function () {
        loadDashboard();
    });

    elements.previousPage.addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage--;
            loadDashboard();
        }
    });

    elements.nextPage.addEventListener("click", function () {
        if (currentPage < totalPages) {
            currentPage++;
            loadDashboard();
        }
    });

    elements.sortBy.addEventListener("change", function () {
        currentPage = 1;
        loadDashboard();
    });

    elements.sortOrder.addEventListener("change", function () {
        currentPage = 1;
        loadDashboard();
    });

    elements.pageSize.addEventListener("change", function () {
        currentPage = 1;
        loadDashboard();
    });

    elements.movieSearch.addEventListener("input", function () {
        clearTimeout(searchTimer);

        searchTimer = setTimeout(function () {
            currentPage = 1;
            loadDashboard();
        }, 450);
    });

    elements.exportCSV.addEventListener("click", exportCSV);

    // AUTOMATIC REFRESH

    setInterval(function () {
        if (!document.hidden && !isLoading) {
            loadDashboard({ automatic: true });
        }
    }, 60000);

    // INITIAL LOAD

    loadDashboard();
});
