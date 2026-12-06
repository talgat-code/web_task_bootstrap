/* ===================================================================
   users.js - Users page script (Task 6)
   Loads the user list from a REST API with fetch() and async/await.
   =================================================================== */

const API_URL = 'https://jsonplaceholder.typicode.com/users';

const loadUsersBtn = document.getElementById('loadUsersBtn');
const usersContainer = document.getElementById('usersContainer');

/* Escapes the text that comes from the API before it is written into
   the page with innerHTML, so that no markup can be injected. */
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/* Builds one Bootstrap card for a single user. */
function buildUserCard(user) {
    return `
        <div class="col-md-6 col-lg-4">
            <div class="card h-100">
                <div class="card-body">
                    <h2 class="card-title h5">${escapeHtml(user.name)}</h2>
                    <h3 class="card-subtitle h6 text-muted mb-3">@${escapeHtml(user.username)}</h3>
                    <p class="card-text mb-0">
                        <a href="mailto:${escapeHtml(user.email)}">${escapeHtml(user.email)}</a>
                    </p>
                </div>
            </div>
        </div>
    `;
}

/* -------------------------------------------------------------------
   Main function: request the users and show them as cards.
   ------------------------------------------------------------------- */
async function loadUsers() {
    // 1. Message shown while the request is running
    usersContainer.innerHTML = '<p class="fs-5 text-muted">Loading users...</p>';
    loadUsersBtn.disabled = true;

    try {
        // 2. Send the GET request and wait for the answer
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error('Users could not be loaded (status ' + response.status + ')');
        }

        // 3. Convert the response to JSON
        const users = await response.json();

        // 4. Build the markup for every user and show the cards
        let cards = '';
        users.forEach(function (user) {
            cards += buildUserCard(user);
        });

        // 5. The loading text is replaced by the grid of cards
        usersContainer.innerHTML = `
            <p class="text-muted">${users.length} users loaded from the API.</p>
            <div class="row g-4">${cards}</div>
        `;
    } catch (error) {
        // The request failed (no network, server error, ...)
        usersContainer.innerHTML =
            '<div class="alert alert-danger">' + escapeHtml(error.message) + '</div>';
    } finally {
        loadUsersBtn.disabled = false;
    }
}

// The button starts the request.
loadUsersBtn.addEventListener('click', loadUsers);
