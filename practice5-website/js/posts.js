/* ===================================================================
   posts.js - Posts page script (Task 7)
   Loads one post by its ID, handles errors with try...catch and
   stores the selected post in localStorage.
   =================================================================== */

const POSTS_URL = 'https://jsonplaceholder.typicode.com/posts';
const SAVED_POST_KEY = 'savedPost';

const postIdInput = document.getElementById('postId');
const findPostBtn = document.getElementById('findPostBtn');
const showSavedPostBtn = document.getElementById('showSavedPostBtn');
const postContainer = document.getElementById('postContainer');

// The post that is shown at the moment; the Save button stores this one.
let currentPost = null;

/* Escapes API text before it is inserted with innerHTML. */
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/* Shows a red alert with an error message. */
function showError(message) {
    currentPost = null;
    postContainer.innerHTML =
        '<div class="alert alert-danger mb-0">' + escapeHtml(message) + '</div>';
}

/* Shows one post inside a card.
   withSaveButton = false is used for the post read back from storage. */
function showPost(post, withSaveButton) {
    const saveButton = withSaveButton
        ? '<button class="btn btn-sm btn-success" id="savePostBtn">Save Post</button>'
        : '<span class="badge text-bg-secondary">loaded from localStorage</span>';

    postContainer.innerHTML = `
        <div class="card">
            <div class="card-body">
                <p class="text-muted small mb-1">Post ID: ${escapeHtml(post.id)}</p>
                <h2 class="card-title h4">${escapeHtml(post.title)}</h2>
                <p class="card-text">${escapeHtml(post.body)}</p>
                ${saveButton}
            </div>
        </div>
    `;

    // The Save button exists only after a successful request.
    if (withSaveButton) {
        document.getElementById('savePostBtn').addEventListener('click', savePost);
    }
}

/* -------------------------------------------------------------------
   Request a single post from the REST API.
   ------------------------------------------------------------------- */
async function findPost() {
    const value = postIdInput.value.trim();

    // Validation of the input field
    if (value === '') {
        showError('Please enter a post ID');
        return;
    }

    const id = Number(value);
    if (Number.isNaN(id) || id < 1 || id > 100) {
        showError('ID must be between 1 and 100');
        return;
    }

    postContainer.innerHTML = '<p class="fs-5 text-muted">Loading post...</p>';
    findPostBtn.disabled = true;

    try {
        const response = await fetch(`${POSTS_URL}/${id}`);

        // The server answered, but not with a success status.
        if (!response.ok) {
            throw new Error('Post could not be loaded');
        }

        const post = await response.json();

        // The API answers with an empty object for a post that does not exist.
        if (!post || !post.id) {
            throw new Error('The requested post does not exist');
        }

        currentPost = post;
        showPost(post, true);
    } catch (error) {
        // Network failure, bad status or missing post all end up here.
        showError(error.message);
    } finally {
        findPostBtn.disabled = false;
    }
}

/* -------------------------------------------------------------------
   Save the post that is displayed into localStorage.
   ------------------------------------------------------------------- */
function savePost() {
    if (currentPost === null) {
        showError('There is no post to save');
        return;
    }

    localStorage.setItem(SAVED_POST_KEY, JSON.stringify(currentPost));

    // A short confirmation under the card.
    const note = document.createElement('div');
    note.className = 'alert alert-success mt-3 mb-0';
    note.textContent = 'Post ' + currentPost.id + ' was saved in localStorage.';
    postContainer.appendChild(note);
}

/* -------------------------------------------------------------------
   Read the saved post back, also after a page reload.
   ------------------------------------------------------------------- */
function showSavedPost() {
    const stored = localStorage.getItem(SAVED_POST_KEY);

    if (stored === null) {
        postContainer.innerHTML =
            '<div class="alert alert-warning mb-0">No saved post found.</div>';
        return;
    }

    const post = JSON.parse(stored);
    showPost(post, false);
}

findPostBtn.addEventListener('click', findPost);
showSavedPostBtn.addEventListener('click', showSavedPost);

// Enter in the input field also starts the search.
postIdInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
        findPost();
    }
});
