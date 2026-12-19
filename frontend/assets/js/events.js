// Events page: loads the events from the database and filters them
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const whenSelect = document.getElementById("when");
const eventList = document.getElementById("eventList");
const eventMessage = document.getElementById("eventMessage");
const resultCount = document.getElementById("resultCount");

function makeEventCard(event) {
    const template = document.getElementById("eventCardTemplate");
    const card = template.content.firstElementChild.cloneNode(true);

    card.querySelector(".event-image").src = event.image;
    card.querySelector(".event-image").alt = `${event.title} poster`;
    card.querySelector(".event-category").textContent = event.category;
    card.querySelector(".event-title").textContent = event.title;
    card.querySelector(".event-description").textContent = event.description;
    card.querySelector(".event-date").textContent = formatDate(event.starts_at);
    card.querySelector(".event-place").textContent = event.place;
    card.querySelector(".event-price").textContent = formatPrice(event.price);
    card.querySelector(".event-link").href = `event-details.html?id=${event.id}`;

    // The date on the picture: "25" and "Jul"
    const day = event.starts_at.split(" ")[0];
    const date = new Date(`${day}T00:00`);
    const month = date.toLocaleDateString("en-GB", { month: "short" });
    card.querySelector(".event-day").textContent = date.getDate();
    card.querySelector(".event-month").textContent = month;

    const seats = card.querySelector(".event-seats");
    const status = card.querySelector(".event-status");
    if (event.is_past) {
        seats.textContent = "This event has taken place";
        status.textContent = "Past event";
        status.classList.add("text-bg-secondary");
        card.querySelector(".event-card").classList.add("is-past");
    } else if (event.seats_left === 0) {
        seats.textContent = "No free places left";
        status.textContent = "Sold out";
        status.classList.add("text-bg-danger");
    } else {
        const when = countdownText(event.starts_at).toLowerCase();
        seats.textContent = `${event.seats_left} of ${event.capacity} places free · ${when}`;
        if (event.seats_left <= event.capacity * 0.1) {
            status.textContent = "Few places left";
            status.classList.add("text-bg-warning");
        } else if (event.price === 0) {
            status.textContent = "Free entry";
            status.classList.add("text-bg-success");
        } else {
            status.remove();
        }
    }
    return card;
}

async function loadEvents() {
    const params = new URLSearchParams({
        search: searchInput.value.trim(),
        category: categorySelect.value,
        when: whenSelect.value
    });

    eventMessage.textContent = "";
    let events;
    try {
        events = await sendRequest(`/api/events?${params}`);
    } catch (error) {
        eventList.textContent = "";
        resultCount.textContent = "";
        showAlert(eventMessage, `Could not load events. ${error.message}`, "danger");
        return;
    }

    eventList.textContent = "";
    if (events.length === 1) {
        resultCount.textContent = "1 event found";
    } else {
        resultCount.textContent = `${events.length} events found`;
    }
    if (events.length === 0) {
        showAlert(eventMessage, "No events match your search.", "warning");
    }
    for (const event of events) {
        eventList.appendChild(makeEventCard(event));
    }
}

async function loadCategories() {
    try {
        const categories = await sendRequest("/api/categories");
        for (const category of categories) {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.name;
            categorySelect.appendChild(option);
        }
    } catch (error) {
        // Without categories the page still shows all events
    }
}

// Wait 300 ms after the last key press, so we do not ask the server on every letter
let searchTimer = null;
searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadEvents, 300);
});
categorySelect.addEventListener("change", loadEvents);
whenSelect.addEventListener("change", loadEvents);
document.getElementById("filterForm").addEventListener("submit", function (event) {
    event.preventDefault();
    loadEvents();
});

// events.html?category=1 opens the page with a category already chosen
const startCategory = new URLSearchParams(location.search).get("category");
loadCategories().then(function () {
    if (startCategory) {
        categorySelect.value = startCategory;
    }
    loadEvents();
});
