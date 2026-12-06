// Task 1
const form = document.getElementById("registerForm");

const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const yearOfBirthInput = document.getElementById("yearOfBirth");
const photoInput = document.getElementById("photo");
const aboutMeInput = document.getElementById("aboutMe");

const usernameError = document.getElementById("usernameError");
const passwordError = document.getElementById("passwordError");
const confirmPasswordError = document.getElementById("confirmPasswordError");
const yearOfBirthError = document.getElementById("yearOfBirthError");
const photoError = document.getElementById("photoError");
const aboutMeError = document.getElementById("aboutMeError");

const wordCount = document.getElementById("wordCount");
const photoPreview = document.getElementById("photoPreview");

const maxPhotoSize = 1024 * 1024;

let photoDataUrl = "";

function countWords(text) {
    const words = text.trim().split(/\s+/);

    if (words[0] === "") {
        return 0;
    }

    return words.length;
}

function calculateAge(yearOfBirth) {
    const currentYear = new Date().getFullYear();
    return currentYear - yearOfBirth;
}

function setError(input, errorSpan, message) {
    input.classList.add("is-invalid");
    errorSpan.textContent = message;
}

function clearErrors() {
    const inputs = [usernameInput, passwordInput, confirmPasswordInput, yearOfBirthInput, photoInput, aboutMeInput];

    for (const input of inputs) {
        input.classList.remove("is-invalid");
    }

    usernameError.textContent = "";
    passwordError.textContent = "";
    confirmPasswordError.textContent = "";
    yearOfBirthError.textContent = "";
    photoError.textContent = "";
    aboutMeError.textContent = "";
}

function validateForm() {
    clearErrors();

    let isValid = true;

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    const yearValue = yearOfBirthInput.value.trim();
    const yearOfBirth = Number(yearValue);
    const currentYear = new Date().getFullYear();
    const aboutMe = aboutMeInput.value;

    if (username.length < 2) {
        setError(usernameInput, usernameError, "Username must be at least 2 characters");
        isValid = false;
    }

    if (password === "") {
        setError(passwordInput, passwordError, "Please enter a password");
        isValid = false;
    }

    if (confirmPassword === "" || password !== confirmPassword) {
        setError(confirmPasswordInput, confirmPasswordError, "Passwords do not match");
        isValid = false;
    }

    if (yearValue === "" || !Number.isInteger(yearOfBirth)) {
        setError(yearOfBirthInput, yearOfBirthError, "Please enter a valid year of birth");
        isValid = false;
    } else if (yearOfBirth < 1900 || yearOfBirth > currentYear) {
        setError(yearOfBirthInput, yearOfBirthError, "Year of birth must be between 1900 and " + currentYear);
        isValid = false;
    } else if (calculateAge(yearOfBirth) <= 18) {
        setError(yearOfBirthInput, yearOfBirthError, "You must be over 18 years old");
        isValid = false;
    }

    if (photoInput.files.length === 0) {
        setError(photoInput, photoError, "Please upload a photo");
        isValid = false;
    } else if (!photoInput.files[0].type.startsWith("image/")) {
        setError(photoInput, photoError, "Please choose an image file");
        isValid = false;
    } else if (photoInput.files[0].size > maxPhotoSize) {
        setError(photoInput, photoError, "The photo must be smaller than 1 MB");
        isValid = false;
    } else if (photoDataUrl === "") {
        setError(photoInput, photoError, "The photo is still loading, please try again");
        isValid = false;
    }

    if (countWords(aboutMe) < 30) {
        setError(aboutMeInput, aboutMeError, "Information must be at least 30 words long");
        isValid = false;
    }

    return isValid;
}

aboutMeInput.addEventListener("input", function () {
    wordCount.textContent = countWords(aboutMeInput.value);
});

function hidePhotoPreview() {
    photoDataUrl = "";
    photoPreview.removeAttribute("src");
    photoPreview.classList.add("d-none");
}

photoInput.addEventListener("change", function () {
    hidePhotoPreview();
    photoInput.classList.remove("is-invalid");
    photoError.textContent = "";

    if (photoInput.files.length === 0) {
        return;
    }

    const file = photoInput.files[0];

    if (!file.type.startsWith("image/")) {
        setError(photoInput, photoError, "Please choose an image file");
        return;
    }

    if (file.size > maxPhotoSize) {
        setError(photoInput, photoError, "The photo must be smaller than 1 MB");
        return;
    }

    const reader = new FileReader();

    reader.onload = function () {
        photoDataUrl = reader.result;
        photoPreview.src = photoDataUrl;
        photoPreview.classList.remove("d-none");
    };

    reader.onerror = function () {
        setError(photoInput, photoError, "The photo could not be read");
    };

    reader.readAsDataURL(file);
});

// Task 5
const profileMessage = document.getElementById("profileMessage");
const profileCard = document.getElementById("profileCard");
const profilePhoto = document.getElementById("profilePhoto");
const profileAvatar = document.getElementById("profileAvatar");
const profileUsername = document.getElementById("profileUsername");
const profileYear = document.getElementById("profileYear");
const profileAge = document.getElementById("profileAge");
const profileAbout = document.getElementById("profileAbout");

const showProfileBtn = document.getElementById("showProfileBtn");
const clearProfileBtn = document.getElementById("clearProfileBtn");

function showMessage(text, type) {
    profileMessage.textContent = "";

    const message = document.createElement("div");
    message.className = "alert alert-" + type + " mb-0";
    message.textContent = text;

    profileMessage.appendChild(message);
}

function showProfile() {
    const savedData = localStorage.getItem("userData");

    if (savedData === null) {
        profileCard.classList.add("d-none");
        showMessage("No saved user data was found.", "warning");
        return;
    }

    const userData = JSON.parse(savedData);

    profileMessage.textContent = "";
    profileUsername.textContent = userData.username;
    profileYear.textContent = userData.yearOfBirth;
    profileAge.textContent = calculateAge(userData.yearOfBirth);
    profileAbout.textContent = userData.aboutMe;

    if (userData.photo) {
        profilePhoto.src = userData.photo;
        profilePhoto.classList.remove("d-none");
        profileAvatar.classList.add("d-none");
    } else {
        profileAvatar.textContent = userData.username.charAt(0).toUpperCase();
        profileAvatar.classList.remove("d-none");
        profilePhoto.removeAttribute("src");
        profilePhoto.classList.add("d-none");
    }

    profileCard.classList.remove("d-none");
}

function clearProfile() {
    localStorage.removeItem("userData");
    profileCard.classList.add("d-none");
    profilePhoto.removeAttribute("src");
    profilePhoto.classList.add("d-none");
    profileAvatar.textContent = "";
    showMessage("The profile was removed from localStorage.", "info");
    updateHeader();
}

showProfileBtn.addEventListener("click", showProfile);
clearProfileBtn.addEventListener("click", clearProfile);

// Task 1
form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!validateForm()) {
        return;
    }

    // Task 5
    const userData = {
        username: usernameInput.value.trim(),
        yearOfBirth: Number(yearOfBirthInput.value),
        aboutMe: aboutMeInput.value.trim(),
        photo: photoDataUrl
    };

    try {
        localStorage.setItem("userData", JSON.stringify(userData));
    } catch (error) {
        setError(photoInput, photoError, "The photo is too large for the browser storage");
        showMessage("The profile could not be saved. Please choose a smaller photo.", "danger");
        return;
    }

    alert("Registration successful!");
    updateHeader();
    showMessage("The profile was saved. Press \"Show Profile\" to see it.", "success");

    form.reset();
    wordCount.textContent = "0";
    hidePhotoPreview();
});
