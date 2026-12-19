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

    // Back to the page that sent the user here; only our own pages, never another site
    const next = new URLSearchParams(location.search).get("next") || "";
    if (/^[a-z-]+\.html(\?[a-z0-9=&]*)?$/.test(next)) {
        location.href = next;
    } else {
        location.href = "profile.html";
    }
});
