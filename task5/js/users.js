// Task 6
const loadUsersBtn = document.getElementById("loadUsersBtn");
const usersContainer = document.getElementById("usersContainer");

async function loadUsers() {
    loadUsersBtn.disabled = true;
    usersContainer.textContent = "Loading users...";

    try {
        const response = await fetch("https://jsonplaceholder.typicode.com/users");

        if (!response.ok) {
            throw new Error("HTTP error: " + response.status);
        }

        const users = await response.json();

        usersContainer.textContent = "";

        const status = document.createElement("p");
        status.className = "text-muted";
        status.textContent = users.length + " users loaded from the API.";

        const row = document.createElement("div");
        row.className = "row g-4";

        for (const user of users) {
            const column = document.createElement("div");
            column.className = "col-md-6 col-lg-4";

            const card = document.createElement("div");
            card.className = "card h-100 border-0 shadow-sm";

            const cardBody = document.createElement("div");
            cardBody.className = "card-body";

            const name = document.createElement("h2");
            name.className = "card-title h5";
            name.textContent = user.name;

            const username = document.createElement("h3");
            username.className = "card-subtitle h6 text-muted mb-3";
            username.textContent = "@" + user.username;

            const email = document.createElement("p");
            email.className = "card-text mb-0";
            email.textContent = user.email;

            cardBody.appendChild(name);
            cardBody.appendChild(username);
            cardBody.appendChild(email);
            card.appendChild(cardBody);
            column.appendChild(card);
            row.appendChild(column);
        }

        usersContainer.appendChild(status);
        usersContainer.appendChild(row);
    } catch (error) {
        usersContainer.textContent = "";

        const errorMessage = document.createElement("div");
        errorMessage.className = "alert alert-danger";
        errorMessage.textContent = "Could not load users: " + error.message;

        usersContainer.appendChild(errorMessage);
    } finally {
        loadUsersBtn.disabled = false;
    }
}

loadUsersBtn.addEventListener("click", loadUsers);
