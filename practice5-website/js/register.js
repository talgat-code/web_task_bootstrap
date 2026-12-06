/* ===================================================================
   register.js - registration page script
   Task 1: validate the registration form with JavaScript
   Task 5: save, show and clear the user profile with localStorage
   =================================================================== */

// The key under which the profile is stored in localStorage.
const STORAGE_KEY = 'userData';

// Form fields
const form = document.getElementById('registerForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirmPassword');
const yearOfBirthInput = document.getElementById('yearOfBirth');
const photoInput = document.getElementById('photo');
const aboutMeInput = document.getElementById('aboutMe');

// Error containers (the <span> next to every field)
const usernameError = document.getElementById('usernameError');
const passwordError = document.getElementById('passwordError');
const confirmPasswordError = document.getElementById('confirmPasswordError');
const yearOfBirthError = document.getElementById('yearOfBirthError');
const photoError = document.getElementById('photoError');
const aboutMeError = document.getElementById('aboutMeError');

// Other elements
const wordCountLabel = document.getElementById('wordCount');
const profileOutput = document.getElementById('profileOutput');
const showProfileBtn = document.getElementById('showProfileBtn');
const clearProfileBtn = document.getElementById('clearProfileBtn');

/* -------------------------------------------------------------------
   Helpers
   ------------------------------------------------------------------- */

// Counts the words of a text: split on whitespace, drop empty pieces.
function countWords(text) {
    return text.trim().split(/\s+/).filter(function (word) {
        return word.length > 0;
    }).length;
}

// Age in years, calculated from the year of birth only.
function calculateAge(yearOfBirth) {
    const currentYear = new Date().getFullYear();
    return currentYear - Number(yearOfBirth);
}

// Removes every error message from the form.
function clearErrors() {
    const messages = [
        usernameError, passwordError, confirmPasswordError,
        yearOfBirthError, photoError, aboutMeError
    ];
    messages.forEach(function (span) {
        span.textContent = '';
    });
}

/* -------------------------------------------------------------------
   TASK 1 - Validation of the registration data.
   Returns true when every field is correct, false otherwise.
   ------------------------------------------------------------------- */
function validateForm() {
    clearErrors();

    let isValid = true;

    // 1. Username: at least 2 characters
    const username = usernameInput.value.trim();
    if (username.length < 2) {
        usernameError.textContent = 'Username must be at least 2 characters';
        isValid = false;
    }

    // 2. Password and confirmation: not empty and equal
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (password === '') {
        passwordError.textContent = 'Please enter a password';
        isValid = false;
    }
    if (confirmPassword === '' || password !== confirmPassword) {
        confirmPasswordError.textContent = 'Passwords do not match';
        isValid = false;
    }

    // 3. Year of birth: the user must be over 18
    const yearValue = yearOfBirthInput.value.trim();
    if (yearValue === '') {
        yearOfBirthError.textContent = 'Please enter your year of birth';
        isValid = false;
    } else {
        const age = calculateAge(yearValue);
        if (age <= 18) {
            yearOfBirthError.textContent = 'You must be over 18 years old';
            isValid = false;
        }
    }

    // 4. Photo: a file must be chosen
    if (photoInput.files.length === 0) {
        photoError.textContent = 'Please upload a photo';
        isValid = false;
    }

    // 5. About me: at least 30 words
    const aboutMe = aboutMeInput.value;
    if (countWords(aboutMe) < 30) {
        aboutMeError.textContent = 'Information must be at least 30 words long';
        isValid = false;
    }

    return isValid;
}

/* -------------------------------------------------------------------
   Form submit: validate, then store the profile (Task 5)
   ------------------------------------------------------------------- */
form.addEventListener('submit', function (event) {
    event.preventDefault();   // the page must not reload

    if (!validateForm()) {
        // The error messages are already shown next to the fields.
        return;
    }

    // All data is correct
    alert('Registration successful!');

    // TASK 5 - build the object and save it with localStorage
    const userData = {
        username: usernameInput.value.trim(),
        yearOfBirth: Number(yearOfBirthInput.value),
        aboutMe: aboutMeInput.value.trim()
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));

    clearErrors();
    profileOutput.innerHTML =
        '<div class="alert alert-success mb-0">The profile was saved. ' +
        'Press "Show Profile" to read it back.</div>';
});

/* -------------------------------------------------------------------
   TASK 5 - Show Profile: read the object back from localStorage
   ------------------------------------------------------------------- */
showProfileBtn.addEventListener('click', function () {
    const stored = localStorage.getItem(STORAGE_KEY);

    // Nothing has been saved yet
    if (stored === null) {
        profileOutput.innerHTML =
            '<div class="alert alert-warning mb-0">No saved user data was found.</div>';
        return;
    }

    const userData = JSON.parse(stored);
    const age = calculateAge(userData.yearOfBirth);

    profileOutput.innerHTML = `
        <div class="profile-box">
            <h3 class="h6 text-uppercase text-muted">Saved profile</h3>
            <p class="mb-1"><strong>Username:</strong> ${userData.username}</p>
            <p class="mb-1"><strong>Year of birth:</strong> ${userData.yearOfBirth}</p>
            <p class="mb-1"><strong>Age:</strong> ${age}</p>
            <p class="mb-0"><strong>About:</strong> ${userData.aboutMe}</p>
        </div>
    `;
});

/* -------------------------------------------------------------------
   TASK 5 - Clear Profile: remove the object from localStorage
   ------------------------------------------------------------------- */
clearProfileBtn.addEventListener('click', function () {
    localStorage.removeItem(STORAGE_KEY);

    profileOutput.innerHTML =
        '<div class="alert alert-info mb-0">The profile was removed from localStorage.</div>';
});

/* -------------------------------------------------------------------
   Small extra: live word counter under the textarea
   ------------------------------------------------------------------- */
aboutMeInput.addEventListener('input', function () {
    wordCountLabel.textContent = countWords(aboutMeInput.value);
});
