// Home page: the "Campus Day / Concert Night" design switcher and the next event.
//
// The switcher changes colours, fonts, images, sizes and texts of this page.
// Layout, logo, menu and green buttons stay the same, so the site keeps its look.
// The colours and sizes are CSS variables in css/home.css; here we only
// change the data-look attribute and the texts and pictures.

const LOOKS = {
    day: {
        title: "Campus life starts here",
        text: "Discover concerts and sports events in Almaty. Choose an event, learn the details and complete a simple registration form.",
        image: "assets/images/tyomny-prince.webp",
        imageAlt: "Concert on campus",
        nextTitle: "Next campus event",
        category: ""            // any category
    },
    night: {
        title: "Feel the music tonight",
        text: "The lights go down and the stage lights up. Find the next concert in Almaty and save your place before it is gone.",
        image: "assets/images/bg-spotlight.jpg",
        imageAlt: "Guitar and microphone in a spotlight on an empty stage",
        nextTitle: "Next concert",
        category: "1"           // Concerts
    }
};

function applyLook(name) {
    const look = LOOKS[name];
    document.body.dataset.look = name;

    document.getElementById("heroTitle").textContent = look.title;
    document.getElementById("heroText").textContent = look.text;
    document.getElementById("heroImage").src = look.image;
    document.getElementById("heroImage").alt = look.imageAlt;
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
    document.getElementById("nextName").textContent = event.title;
    document.getElementById("nextDescription").textContent = event.description;
    document.getElementById("nextDate").textContent = formatDate(event.starts_at);
    document.getElementById("nextPlace").textContent = event.place;
    document.getElementById("nextPrice").textContent = formatPrice(event.price);
    document.getElementById("nextLink").href = "event-details.html?id=" + event.id;
    box.classList.remove("d-none");
}

for (const button of document.querySelectorAll("button[data-look]")) {
    button.addEventListener("click", function () {
        applyLook(button.dataset.look);
    });
}

// Open the page with the design that was chosen last time
const savedLook = localStorage.getItem("look");
applyLook(savedLook in LOOKS ? savedLook : "day");
