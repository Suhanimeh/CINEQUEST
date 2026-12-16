
const DOSSIER_API = "/api/research-dossiers";
const MOVIE_API = "/api/resources?limit=100";

// AUTHENTICATION

const getAuthHeaders = (includeContentType = false) => {
    const token = localStorage.getItem("token");

    const headers = {};

    if (includeContentType) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    return headers;
};

// DOM ELEMENTS

const dossierForm = document.getElementById("dossierForm");
const dossierId = document.getElementById("dossierId");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const movieSelect = document.getElementById("movie");
const questionsInput = document.getElementById("researchQuestions");
const observationsInput = document.getElementById("observations");

const formHeading = document.getElementById("formHeading");
const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");
const formMessage = document.getElementById("formMessage");

const dossierList = document.getElementById("dossierList");
const loadingMessage = document.getElementById("loadingMessage");
const emptyMessage = document.getElementById("emptyMessage");
const errorMessage = document.getElementById("errorMessage");

let dossiers = [];

// HELPERS

const splitLines = (value) => {
    return value
        .split("\n")
        .map(item => item.trim())
        .filter(item => item.length > 0);
};

const showMessage = (message, isError = false) => {
    formMessage.textContent = message;
    formMessage.style.color = isError ? "#e17c7c" : "#c9a45c";
};

const createTextElement = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
};

// LOAD MOVIES

const loadMovies = async () => {
    try {
        const response = await fetch(MOVIE_API, {
            headers: getAuthHeaders()
        });

        if (!response.ok) {
            throw new Error("Unable to load movies");
        }

        const result = await response.json();
        const movies = result.data || [];

        movieSelect.innerHTML = '<option value="">Select a movie</option>';

        movies.forEach(movie => {
            const option = document.createElement("option");
            option.value = movie._id;
            option.textContent = movie.title;
            movieSelect.appendChild(option);
        });

    } catch (error) {
        console.error("Movie loading error:", error);
        showMessage("Could not load the movie list.", true);
    }
};

// DISPLAY DOSSIERS

const displayDossiers = () => {
    dossierList.innerHTML = "";

    loadingMessage.hidden = true;
    errorMessage.hidden = true;
    emptyMessage.hidden = dossiers.length > 0;

    dossiers.forEach(dossier => {
        const card = document.createElement("article");
        card.className = "dossier-card";

        const heading = createTextElement(
            "h3",
            "",
            dossier.title
        );

        const description = createTextElement(
            "p",
            "",
            dossier.description || "No description provided."
        );

        const movieName = dossier.movie && dossier.movie.title
            ? dossier.movie.title
            : "No movie linked";

        const movie = createTextElement(
            "div",
            "dossier-movie",
            "Related movie: " + movieName
        );

        card.appendChild(heading);
        card.appendChild(description);
        card.appendChild(movie);

        if (dossier.researchQuestions?.length) {
            card.appendChild(
                createTextElement("strong", "", "Research Questions")
            );

            dossier.researchQuestions.forEach(question => {
                card.appendChild(
                    createTextElement("p", "", "• " + question)
                );
            });
        }

        if (dossier.observations?.length) {
            card.appendChild(
                createTextElement("strong", "", "Observations")
            );

            dossier.observations.forEach(observation => {
                card.appendChild(
                    createTextElement("p", "", "• " + observation)
                );
            });
        }

        const actions = document.createElement("div");
        actions.className = "dossier-card-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editDossier(dossier);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteDossier(dossier._id);
        });

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);
        card.appendChild(actions);

        dossierList.appendChild(card);
    });
};

// LOAD DOSSIERS

const loadDossiers = async () => {
    loadingMessage.hidden = false;
    emptyMessage.hidden = true;
    errorMessage.hidden = true;

    try {
        const response = await fetch(DOSSIER_API, {
            headers: getAuthHeaders()
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load research dossiers");
        }

        dossiers = Array.isArray(result)
            ? result
            : result.data || [];

        displayDossiers();

    } catch (error) {
        console.error("Dossier loading error:", error);

        loadingMessage.hidden = true;
        errorMessage.hidden = false;
        errorMessage.textContent = error.message;
    }
};

// CREATE / UPDATE DOSSIER

dossierForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = dossierId.value;

    const dossierData = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        movie: movieSelect.value || null,
        researchQuestions: splitLines(questionsInput.value),
        observations: splitLines(observationsInput.value)
    };

    if (!dossierData.title) {
        showMessage("Please enter a dossier title.", true);
        return;
    }

    const isEditing = Boolean(id);

    const url = isEditing
        ? `${DOSSIER_API}/${id}`
        : DOSSIER_API;

    const method = isEditing ? "PUT" : "POST";

    try {
        submitButton.disabled = true;

        const response = await fetch(url, {
            method,
            headers: getAuthHeaders(true),
            body: JSON.stringify(dossierData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to save dossier");
        }

        showMessage(
            isEditing
                ? "Research dossier updated successfully."
                : "Research dossier created successfully."
        );

        resetForm();
        await loadDossiers();

    } catch (error) {
        console.error("Dossier save error:", error);
        showMessage(error.message, true);

    } finally {
        submitButton.disabled = false;
    }
});

// EDIT DOSSIER

const editDossier = (dossier) => {
    dossierId.value = dossier._id;
    titleInput.value = dossier.title || "";
    descriptionInput.value = dossier.description || "";

    movieSelect.value = dossier.movie
        ? dossier.movie._id
        : "";

    questionsInput.value = (dossier.researchQuestions || []).join("\n");
    observationsInput.value = (dossier.observations || []).join("\n");

    formHeading.textContent = "Edit Research Dossier";
    submitButton.textContent = "Update Dossier";
    cancelButton.hidden = false;

    showMessage("You are editing an existing dossier.");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
};

// DELETE DOSSIER

const deleteDossier = async (id) => {
    const confirmed = window.confirm(
        "Are you sure you want to delete this research dossier?"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`${DOSSIER_API}/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders()
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to delete dossier");
        }

        showMessage("Research dossier deleted successfully.");

        if (dossierId.value === id) {
            resetForm();
        }

        await loadDossiers();

    } catch (error) {
        console.error("Dossier delete error:", error);
        showMessage(error.message, true);
    }
};

// RESET FORM

const resetForm = () => {
    dossierForm.reset();

    dossierId.value = "";
    formHeading.textContent = "Create a New Dossier";
    submitButton.textContent = "Create Dossier";
    cancelButton.hidden = true;
};

cancelButton.addEventListener("click", () => {
    resetForm();
    showMessage("Editing cancelled.");
});

// INITIALIZE PAGE

const initializePage = async () => {
    if (!localStorage.getItem("token")) {
        showMessage("Please sign in to manage research dossiers.", true);
        loadingMessage.hidden = true;
        errorMessage.hidden = false;
        errorMessage.textContent = "Your login session was not found. Please sign in again.";
        return;
    }

    await loadMovies();
    await loadDossiers();
};

initializePage();
