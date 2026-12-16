
document.addEventListener("DOMContentLoaded", async () => {

    const token = localStorage.getItem("token");
    const logoutButton = document.getElementById("logoutButton");

    if (!token) {
        window.location.replace("/login");
        return;
    }

    // LOGOUT
    if (logoutButton) {
        logoutButton.addEventListener("click", async () => {

            try {
                await fetch("/api/auth/logout", {
                    method: "POST"
                });
            } catch (error) {
                console.error("Logout error:", error);
            }

            localStorage.removeItem("token");
            localStorage.removeItem("user");

            window.location.replace("/login");
        });
    }

    // VERIFY LOGIN
    try {
        const response = await fetch("/api/auth/me", {
            headers: {
                Authorization: "Bearer " + token
            }
        });

        if (!response.ok) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            window.location.replace("/login");
        }

    } catch (error) {
        console.error("Authentication error:", error);
    }

});
