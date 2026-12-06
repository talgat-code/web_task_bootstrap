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

function clearErrors() {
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
        usernameError.textContent = "Username must be at least 2 characters";
        isValid = false;
    }

    if (password === "") {
        passwordError.textContent = "Please enter a password";
        isValid = false;
    }

    if (confirmPassword === "" || password !== confirmPassword) {
        confirmPasswordError.textContent = "Passwords do not match";
        isValid = false;
    }

    if (yearValue === "" || !Number.isInteger(yearOfBirth)) {
        yearOfBirthError.textContent = "Please enter a valid year of birth";
        isValid = false;
    } else if (yearOfBirth < 1900 || yearOfBirth > currentYear) {
        yearOfBirthError.textContent = "Year of birth must be between 1900 and " + currentYear;
        isValid = false;
    } else if (calculateAge(yearOfBirth) <= 18) {
        yearOfBirthError.textContent = "You must be over 18 years old";
        isValid = false;
    }

    if (photoInput.files.length === 0) {
        photoError.textContent = "Please upload a photo";
        isValid = false;
    }

    if (countWords(aboutMe) < 30) {
        aboutMeError.textContent = "Information must be at least 30 words long";
        isValid = false;
    }

    return isValid;
}

aboutMeInput.addEventListener("input", function () {
    wordCount.textContent = countWords(aboutMeInput.value);
});

// Task 5
const profileOutput = document.getElementById("profileOutput");
const showProfileBtn = document.getElementById("showProfileBtn");
const clearProfileBtn = document.getElementById("clearProfileBtn");

function showMessage(text, type) {
    profileOutput.textContent = "";

    const message = document.createElement("div");
    message.className = "alert alert-" + type + " mb-0";
    message.textContent = text;

    profileOutput.appendChild(message);
}

function showProfile() {
    const savedData = localStorage.getItem("userData");

    if (savedData === null) {
        showMessage("No saved user data was found.", "warning");
        return;
    }

    const userData = JSON.parse(savedData);

    profileOutput.textContent = "";

    const profileBox = document.createElement("div");
    profileBox.className = "p-4 border-start border-4 bg-warning bg-opacity-10 border-warning-subtle";

    const usernameLine = document.createElement("p");
    usernameLine.className = "mb-1";
    usernameLine.textContent = "Username: " + userData.username;

    const yearLine = document.createElement("p");
    yearLine.className = "mb-1";
    yearLine.textContent = "Year of birth: " + userData.yearOfBirth;

    const ageLine = document.createElement("p");
    ageLine.className = "mb-1";
    ageLine.textContent = "Age: " + calculateAge(userData.yearOfBirth);

    const aboutLine = document.createElement("p");
    aboutLine.className = "mb-0";
    aboutLine.textContent = "About: " + userData.aboutMe;

    profileBox.append(usernameLine, yearLine, ageLine, aboutLine);
    profileOutput.appendChild(profileBox);
}

function clearProfile() {
    localStorage.removeItem("userData");
    showMessage("The profile was removed from localStorage.", "info");
}

showProfileBtn.addEventListener("click", showProfile);
clearProfileBtn.addEventListener("click", clearProfile);

// Task 1
form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!validateForm()) {
        return;
    }

    alert("Registration successful!");

    // Task 5
    const userData = {
        username: usernameInput.value.trim(),
        yearOfBirth: Number(yearOfBirthInput.value),
        aboutMe: aboutMeInput.value.trim()
    };

    localStorage.setItem("userData", JSON.stringify(userData));

    showMessage("The profile was saved. Press \"Show Profile\" to see it.", "success");
});
