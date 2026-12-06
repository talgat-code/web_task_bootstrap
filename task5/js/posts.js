// Task 7
const postIdInput = document.getElementById("postId");
const findPostBtn = document.getElementById("findPostBtn");
const savePostBtn = document.getElementById("savePostBtn");
const showSavedPostBtn = document.getElementById("showSavedPostBtn");
const postContainer = document.getElementById("postContainer");

let currentPost = null;

function showMessage(text, type) {
    postContainer.textContent = "";

    const message = document.createElement("div");
    message.className = "alert alert-" + type + " mb-0";
    message.textContent = text;

    postContainer.appendChild(message);
}

function showPost(post) {
    postContainer.textContent = "";

    const card = document.createElement("div");
    card.className = "card border-0 shadow-sm";

    const cardBody = document.createElement("div");
    cardBody.className = "card-body";

    const postId = document.createElement("p");
    postId.className = "text-muted small mb-1";
    postId.textContent = "Post ID: " + post.id;

    const title = document.createElement("h2");
    title.className = "card-title h4";
    title.textContent = post.title;

    const text = document.createElement("p");
    text.className = "card-text";
    text.textContent = post.body;

    cardBody.appendChild(postId);
    cardBody.appendChild(title);
    cardBody.appendChild(text);
    card.appendChild(cardBody);
    postContainer.appendChild(card);
}

async function findPost() {
    currentPost = null;
    savePostBtn.disabled = true;

    const value = postIdInput.value.trim();
    const id = Number(value);

    if (value === "") {
        showMessage("Please enter a post ID", "danger");
        return;
    }

    if (!Number.isInteger(id)) {
        showMessage("Post ID must be a whole number", "danger");
        return;
    }

    if (id < 1 || id > 100) {
        showMessage("ID must be between 1 and 100", "danger");
        return;
    }

    findPostBtn.disabled = true;
    postContainer.textContent = "Loading post...";

    try {
        const response = await fetch("https://jsonplaceholder.typicode.com/posts/" + id);

        if (response.status === 404) {
            throw new Error("The requested post does not exist");
        }

        if (!response.ok) {
            throw new Error("Post could not be loaded");
        }

        const post = await response.json();

        currentPost = post;
        showPost(post);
        savePostBtn.disabled = false;
    } catch (error) {
        if (error instanceof TypeError) {
            showMessage("Network error. Check your internet connection.", "danger");
        } else {
            showMessage(error.message, "danger");
        }
    } finally {
        findPostBtn.disabled = false;
    }
}

function savePost() {
    if (currentPost === null) {
        return;
    }

    localStorage.setItem("savedPost", JSON.stringify(currentPost));

    const note = document.createElement("div");
    note.className = "alert alert-success mt-3 mb-0";
    note.textContent = "Post " + currentPost.id + " was saved in localStorage.";

    postContainer.appendChild(note);
}

function showSavedPost() {
    currentPost = null;
    savePostBtn.disabled = true;

    const savedPost = localStorage.getItem("savedPost");

    if (savedPost === null) {
        showMessage("No saved post found.", "warning");
        return;
    }

    const post = JSON.parse(savedPost);
    showPost(post);
}

findPostBtn.addEventListener("click", findPost);
savePostBtn.addEventListener("click", savePost);
showSavedPostBtn.addEventListener("click", showSavedPost);

postIdInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        findPost();
    }
});
