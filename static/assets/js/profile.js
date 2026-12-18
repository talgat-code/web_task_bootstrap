// Profile page.
// Guest: sign-up form, checked with JavaScript, then sent to POST /api/auth/register.
// Logged-in user: profile card and "My events" with a Cancel button.

const form = document.getElementById("signUpForm");
const FIELDS = ["username", "email", "password", "confirm_password", "year_of_birth", "photo", "about"];
const MAX_PHOTO_SIZE = 1024 * 1024;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let photoDataUrl = "";

// ---------- form checks ----------

function countWords(text) {
    const words = text.trim().split(/\s+/);
    return words[0] === "" ? 0 : words.length;
}

function setError(id, message) {
    document.getElementById(id).classList.add("is-invalid");
    document.getElementById(id + "Error").textContent = message;
}

function clearErrors() {
    for (const id of FIELDS) {
        document.getElementById(id).classList.remove("is-invalid");
        document.getElementById(id + "Error").textContent = "";
    }
}

// The same rules are checked again on the server (app.py, check_new_user)
function validateForm(data) {
    clearErrors();
    let isValid = true;
    const currentYear = new Date().getFullYear();

    if (data.username.length < 2) {
        setError("username", "Username must be at least 2 characters.");
        isValid = false;
    }
    if (!EMAIL_PATTERN.test(data.email)) {
        setError("email", "Please enter a valid email address.");
        isValid = false;
    }
    if (data.password.length < 8) {
        setError("password", "Password must be at least 8 characters.");
        isValid = false;
    }
    if (data.confirm_password === "" || data.password !== data.confirm_password) {
        setError("confirm_password", "Passwords do not match.");
        isValid = false;
    }
    if (!Number.isInteger(data.year_of_birth)) {
        setError("year_of_birth", "Please enter a valid year of birth.");
        isValid = false;
    } else if (data.year_of_birth < 1900 || data.year_of_birth > currentYear) {
        setError("year_of_birth", "Year of birth must be between 1900 and " + currentYear + ".");
        isValid = false;
    } else if (currentYear - data.year_of_birth <= 18) {
        setError("year_of_birth", "You must be over 18 years old.");
        isValid = false;
    }
    if (data.photo === "") {
        setError("photo", "Please upload a photo.");
        isValid = false;
    }
    if (countWords(data.about) < 30) {
        setError("about", "Information must be at least 30 words long.");
        isValid = false;
    }
    return isValid;
}

// ---------- photo ----------

function hidePhotoPreview() {
    photoDataUrl = "";
    document.getElementById("photoPreview").classList.add("d-none");
}

// FileReader turns the chosen file into a "data:image/...;base64,..." text,
// which can be shown in <img> and sent to the server inside JSON
document.getElementById("photo").addEventListener("change", function () {
    const input = document.getElementById("photo");
    hidePhotoPreview();
    input.classList.remove("is-invalid");
    document.getElementById("photoError").textContent = "";

    const file = input.files[0];
    if (!file) {
        return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
        setError("photo", "Please choose a PNG, JPG or WEBP image.");
        return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
        setError("photo", "The photo must be smaller than 1 MB.");
        return;
    }

    const reader = new FileReader();
    reader.onload = function () {
        photoDataUrl = reader.result;
        const preview = document.getElementById("photoPreview");
        preview.src = photoDataUrl;
        preview.classList.remove("d-none");
    };
    reader.onerror = function () {
        setError("photo", "The photo could not be read.");
    };
    reader.readAsDataURL(file);
});

document.getElementById("about").addEventListener("input", function () {
    document.getElementById("wordCount").textContent = countWords(this.value);
});

// ---------- sign up ----------

form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const data = {
        username: document.getElementById("username").value.trim(),
        email: document.getElementById("email").value.trim().toLowerCase(),
        password: document.getElementById("password").value,
        confirm_password: document.getElementById("confirm_password").value,
        year_of_birth: Number(document.getElementById("year_of_birth").value),
        about: document.getElementById("about").value.trim(),
        photo: photoDataUrl
    };
    if (document.getElementById("year_of_birth").value.trim() === "") {
        data.year_of_birth = NaN;
    }
    if (!validateForm(data)) {
        return;
    }

    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    try {
        await sendRequest("/api/auth/register", "POST", data);
    } catch (error) {
        // The server found a problem: show it under the right field
        if (FIELDS.includes(error.field)) {
            setError(error.field, error.message);
        } else {
            showAlert(document.getElementById("pageMessage"), error.message, "danger");
        }
        return;
    } finally {
        button.disabled = false;
    }
    location.reload();   // the page now opens as the new user's profile
});

// ---------- profile and my events ----------

function showProfile(user) {
    document.getElementById("pageTitle").textContent = "My Profile";
    document.getElementById("pageText").textContent = "Your account and the events you registered for.";
    document.getElementById("profileUsername").textContent = user.username;
    document.getElementById("profileEmail").textContent = user.email;
    document.getElementById("profileYear").textContent = user.year_of_birth;
    document.getElementById("profileAbout").textContent = user.about || "";

    const photo = document.getElementById("profilePhoto");
    const avatar = document.getElementById("profileAvatar");
    if (user.photo) {
        photo.src = user.photo;
        photo.classList.remove("d-none");
        avatar.classList.add("d-none");
    } else {
        avatar.textContent = user.username.charAt(0).toUpperCase();
    }
}

function makeRegistrationCard(registration) {
    const template = document.getElementById("registrationTemplate");
    const card = template.content.firstElementChild.cloneNode(true);

    card.querySelector(".registration-image").src = registration.image;
    card.querySelector(".registration-image").alt = registration.title + " poster";
    card.querySelector(".registration-title").textContent = registration.title;
    card.querySelector(".registration-title").href = "event-details.html?id=" + registration.event_id;
    card.querySelector(".registration-date").textContent = formatDate(registration.starts_at);
    card.querySelector(".registration-place").textContent = registration.place;

    const status = card.querySelector(".registration-status");
    const cancelButton = card.querySelector(".registration-cancel");
    if (registration.status === "cancelled") {
        status.textContent = "Cancelled";
        status.classList.add("text-bg-secondary");
        cancelButton.remove();
    } else if (registration.is_past) {
        status.textContent = "Visited";
        status.classList.add("text-bg-light");
        cancelButton.remove();
    } else {
        status.textContent = "Registered";
        status.classList.add("text-bg-success");
        cancelButton.dataset.id = registration.id;
    }
    return card;
}

async function loadRegistrations() {
    const list = document.getElementById("registrationList");
    const message = document.getElementById("registrationMessage");
    message.textContent = "";

    let registrations;
    try {
        registrations = await sendRequest("/api/my/registrations");
    } catch (error) {
        showAlert(message, "Could not load your events. " + error.message, "danger");
        return;
    }

    list.textContent = "";
    if (registrations.length === 0) {
        showAlert(message, "You have not registered for any event yet.", "info");
    }
    for (const registration of registrations) {
        list.appendChild(makeRegistrationCard(registration));
    }
}

// One listener for all Cancel buttons (event delegation),
// so it also works for cards that are created later
document.getElementById("registrationList").addEventListener("click", async function (event) {
    const button = event.target.closest(".registration-cancel");
    if (button === null) {
        return;
    }
    if (!confirm("Cancel this registration?")) {
        return;
    }
    try {
        await sendRequest("/api/my/registrations/" + button.dataset.id, "DELETE");
    } catch (error) {
        showAlert(document.getElementById("registrationMessage"), error.message, "danger");
        return;
    }
    loadRegistrations();
});

document.getElementById("logoutBtn").addEventListener("click", async function () {
    await sendRequest("/api/auth/logout", "POST");
    location.href = "index.html";
});

accountReady.then(function (user) {
    if (user.logged_in) {
        showProfile(user);
        document.getElementById("userArea").classList.remove("d-none");
        loadRegistrations();
    } else {
        document.getElementById("guestArea").classList.remove("d-none");
    }
});
