// Home page: the "Campus Day / Concert Season" design switcher,
// the numbers under the hero and the next event.
//
// The switcher changes colours, fonts, the background photo, sizes and texts
// of this page. Layout, logo, menu and green buttons stay the same, so the
// site keeps its look. Colours, fonts, sizes and photos are in css/home.css
// (they depend on body[data-look]); here we change that attribute and the texts.

const LOOKS = {
    day: {
        label: "Almaty \u00b7 Season 2027",
        title: "Campus life starts here",
        text: "Discover concerts and sports events in Almaty. Choose an event, learn the details and complete a simple registration form.",
        nextTitle: "Next campus event",
        category: ""            // any category
    },
    concert: {
        label: "Live on stage",
        title: "Feel the music live",
        text: "The lights go down and the stage lights up. Find the next concert in Almaty and save your place before it is gone.",
        nextTitle: "Next concert",
        category: "1"           // Concerts
    }
};

function applyLook(name) {
    const look = LOOKS[name];
    document.body.dataset.look = name;

    document.getElementById("heroLabel").textContent = look.label;
    document.getElementById("heroTitle").textContent = look.title;
    document.getElementById("heroText").textContent = look.text;
    document.getElementById("nextTitle").textContent = look.nextTitle;

    for (const button of document.querySelectorAll("[data-look]")) {
        if (button.tagName === "BUTTON") {
            button.setAttribute("aria-pressed", String(button.dataset.look === name));
        }
    }

    localStorage.setItem("look", name);
    loadNextEvent(look.category);
}

// If the user clicks the switcher quickly, an older answer can arrive
// after a newer one. Each request gets a number; old answers are ignored.
let lastRequest = 0;

async function loadNextEvent(category) {
    const box = document.getElementById("nextEvent");
    const message = document.getElementById("nextMessage");
    const requestNumber = ++lastRequest;
    message.textContent = "";

    let events;
    try {
        events = await sendRequest("/api/events?when=upcoming&category=" + category);
        if (requestNumber !== lastRequest) {
            return;
        }
    } catch (error) {
        box.classList.add("d-none");
        showAlert(message, "Could not load the next event. " + error.message, "danger");
        return;
    }
    if (events.length === 0) {
        box.classList.add("d-none");
        showAlert(message, "New events will be announced soon.", "info");
        return;
    }

    const event = events[0];   // the API sorts upcoming events by date
    document.getElementById("nextImage").src = event.image;
    document.getElementById("nextImage").alt = event.title + " poster";
    document.getElementById("nextCountdown").textContent = countdownText(event.starts_at);
    document.getElementById("nextName").textContent = event.title;
    document.getElementById("nextDescription").textContent = event.description;
    document.getElementById("nextDate").textContent = formatDate(event.starts_at);
    document.getElementById("nextPlace").textContent = event.place;
    document.getElementById("nextPrice").textContent = formatPrice(event.price);
    document.getElementById("nextLink").href = "event-details.html?id=" + event.id;
    box.classList.remove("d-none");
}

// Three numbers under the hero, counted from the upcoming events
async function loadStats() {
    let events;
    try {
        events = await sendRequest("/api/events?when=upcoming");
    } catch (error) {
        return;   // the dashes stay, the rest of the page works
    }
    let seats = 0;
    let freeEntry = 0;
    for (const event of events) {
        seats += event.seats_left;
        if (event.price === 0) {
            freeEntry += 1;
        }
    }
    document.getElementById("statEvents").textContent = events.length;
    document.getElementById("statSeats").textContent = seats;
    document.getElementById("statFree").textContent = freeEntry;
}

for (const button of document.querySelectorAll("button[data-look]")) {
    button.addEventListener("click", function () {
        applyLook(button.dataset.look);
    });
}

// Open the page with the design that was chosen last time
const savedLook = localStorage.getItem("look");
applyLook(savedLook in LOOKS ? savedLook : "day");
loadStats();
