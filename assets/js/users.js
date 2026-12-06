// Task 6
const loadUsersBtn = document.getElementById("loadUsersBtn");
const usersContainer = document.getElementById("usersContainer");

function showSpinner() {
    usersContainer.textContent = "";

    const spinner = document.createElement("div");
    spinner.className = "spinner-border text-success";
    spinner.setAttribute("role", "status");

    const label = document.createElement("span");
    label.className = "visually-hidden";
    label.textContent = "Loading...";

    spinner.appendChild(label);
    usersContainer.appendChild(spinner);
}

async function loadUsers() {
    loadUsersBtn.disabled = true;
    showSpinner();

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
            column.className = "col-12 col-sm-6 col-lg-4";

            const card = document.createElement("article");
            card.className = "card h-100 rounded-0";

            const cardBody = document.createElement("div");
            cardBody.className = "card-body p-4";

            const header = document.createElement("div");
            header.className = "d-flex align-items-center gap-3 mb-3";

            const avatar = document.createElement("span");
            avatar.className = "d-flex align-items-center justify-content-center bg-success text-white rounded-circle fw-bold fs-5 flex-shrink-0";
            avatar.style.width = "48px";
            avatar.style.height = "48px";
            avatar.textContent = user.name.charAt(0).toUpperCase();

            const name = document.createElement("h2");
            name.className = "fw-bold fs-5 mb-0";
            name.textContent = user.name;

            header.appendChild(avatar);
            header.appendChild(name);

            const username = document.createElement("h3");
            username.className = "fs-6 text-muted mb-3";
            username.textContent = "@" + user.username;

            const email = document.createElement("p");
            email.className = "mb-0";
            email.textContent = user.email;

            cardBody.appendChild(header);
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
