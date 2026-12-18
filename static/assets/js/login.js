// Login page: sends email and password to POST /api/auth/login
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    if (email === "" || password === "") {
        showAlert(loginMessage, "Please enter your email and password.", "danger");
        return;
    }

    try {
        await sendRequest("/api/auth/login", "POST", { email: email, password: password });
    } catch (error) {
        showAlert(loginMessage, error.message, "danger");
        return;
    }

    // Go back to the page that sent the user here, for example register.html?event=2.
    // Only our own pages are allowed, never a link to another site.
    const next = new URLSearchParams(location.search).get("next") || "";
    if (/^[a-z-]+\.html(\?[a-z0-9=&]*)?$/.test(next)) {
        location.href = next;
    } else {
        location.href = "profile.html";
    }
});
