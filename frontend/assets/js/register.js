// Event registration page: register.html or register.html?event=2
const eventForm = document.getElementById("eventForm");
const eventSelect = document.getElementById("event");
const formMessage = document.getElementById("formMessage");
let upcomingEvents = [];

function showEventInfo() {
    const event = upcomingEvents.find(function (item) {
        return String(item.id) === eventSelect.value;
    });
    const info = document.getElementById("eventInfo");
    if (event === undefined) {
        info.textContent = "";
        return;
    }
    const parts = [
        formatDate(event.starts_at),
        event.place,
        formatPrice(event.price),
        `${event.seats_left} places free`
    ];
    info.textContent = parts.join(" · ");
}

async function loadUpcomingEvents() {
    try {
        upcomingEvents = await sendRequest("/api/events?when=upcoming");
    } catch (error) {
        showAlert(formMessage, `Could not load events. ${error.message}`, "danger");
        return;
    }
    for (const event of upcomingEvents) {
        const label = `${event.title} (${formatDate(event.starts_at)})`;
        const option = new Option(label, event.id);
        option.disabled = event.seats_left <= 0;
        eventSelect.appendChild(option);
    }

    const chosen = new URLSearchParams(location.search).get("event");
    if (chosen) {
        eventSelect.value = chosen;
    }
    showEventInfo();
}

function setFieldError(id, text) {
    document.getElementById(id).classList.toggle("is-invalid", text !== "");
    document.getElementById(`${id}Error`).textContent = text;
}

eventForm.addEventListener("submit", async function (submitEvent) {
    submitEvent.preventDefault();
    formMessage.textContent = "";

    let isValid = true;
    setFieldError("event", "");
    setFieldError("agreement", "");
    if (eventSelect.value === "") {
        setFieldError("event", "Please choose an event.");
        isValid = false;
    }
    if (!document.getElementById("agreement").checked) {
        setFieldError("agreement", "Please confirm that the information is correct.");
        isValid = false;
    }
    if (!isValid) {
        return;
    }

    const url = `/api/events/${eventSelect.value}/registrations`;
    const comment = document.getElementById("comment").value.trim();

    let registration;
    try {
        registration = await sendRequest(url, "POST", { comment: comment });
    } catch (error) {
        showAlert(formMessage, error.message, "danger");
        return;
    }
    location.href = `confirmation.html?id=${registration.id}`;
});

eventSelect.addEventListener("change", showEventInfo);

accountReady.then(function (user) {
    if (!user.logged_in) {
        // A guest sees the form, but it is switched off until they log in
        document.getElementById("loginNotice").classList.remove("d-none");
        const backUrl = encodeURIComponent(`register.html${location.search}`);
        document.getElementById("loginLink").href = `login.html?next=${backUrl}`;
        for (const element of eventForm.elements) {
            element.disabled = true;
        }
    } else {
        document.getElementById("accountName").value = user.username;
        document.getElementById("accountEmail").value = user.email;
    }
    loadUpcomingEvents();
});
