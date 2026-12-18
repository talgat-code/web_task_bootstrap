// Event page: event-details.html?id=1
// Shows the event from our database, the weather (Open-Meteo API),
// songs of the artist (iTunes Search API) and the reviews.

const eventId = new URLSearchParams(location.search).get("id");
const pageMessage = document.getElementById("pageMessage");
const ALMATY = { latitude: 43.24, longitude: 76.89 };

// Open-Meteo sends a number for the weather; these are the main ones
const WEATHER_TEXT = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain", 71: "Light snow", 73: "Snow",
    75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Heavy showers",
    85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm"
};

function stars(rating) {
    return "★".repeat(rating) + "☆".repeat(5 - rating);
}

// ---------- the event ----------

function showEvent(event) {
    document.title = "Campus Events | " + event.title;
    document.getElementById("eventImage").src = event.image;
    document.getElementById("eventImage").alt = event.title + " poster";
    document.getElementById("eventCategory").textContent = event.category;
    document.getElementById("eventTitle").textContent = event.title;
    document.getElementById("eventDescription").textContent = event.description;
    document.getElementById("eventDate").textContent = formatDate(event.starts_at);
    document.getElementById("eventDuration").textContent = event.duration + " minutes";
    document.getElementById("eventPlace").textContent =
        event.address ? event.place + ", " + event.address : event.place;
    document.getElementById("mapLink").href = "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(event.place + ", " + (event.address || "Almaty"));

    const countdown = document.getElementById("eventCountdown");
    if (!event.is_past) {
        countdown.textContent = countdownText(event.starts_at);
        countdown.classList.remove("hidden");
    }
    document.getElementById("eventPrice").textContent = formatPrice(event.price);
    document.getElementById("eventAge").textContent = event.age_limit > 0 ? event.age_limit + "+" : "For everyone";
    document.getElementById("eventSeats").textContent = event.seats_left + " of " + event.capacity;

    const rating = document.getElementById("eventRating");
    rating.textContent = event.rating === null ? "" :
        stars(Math.round(event.rating)) + " " + event.rating + " (" + event.reviews.length + " reviews)";

    const programme = document.getElementById("programme");
    programme.textContent = "";
    for (const line of (event.programme || "").split("\n")) {
        if (line.trim() !== "") {
            const item = document.createElement("li");
            item.textContent = line.trim();
            programme.appendChild(item);
        }
    }

    showRegisterState(event);
}

// The Register button depends on the date, free places and the user
function showRegisterState(event) {
    const button = document.getElementById("registerButton");
    const status = document.getElementById("registerStatus");
    button.href = "register.html?event=" + event.id;
    button.classList.remove("hidden");

    if (event.is_past) {
        button.classList.add("hidden");
        status.textContent = event.my_status === "active" ? "You visited this event." : "This event has taken place.";
    } else if (event.my_status === "active") {
        button.classList.add("hidden");
        status.innerHTML = 'You are registered. <a href="profile.html">See my events</a>';
    } else if (event.seats_left <= 0) {
        button.classList.add("hidden");
        status.textContent = "Sorry, no free places left.";
    } else {
        status.textContent = "";
    }
}

function showReviews(event) {
    const list = document.getElementById("reviewList");
    list.textContent = "";
    if (event.reviews.length === 0) {
        list.innerHTML = '<p class="muted">No reviews yet.</p>';
    }
    for (const review of event.reviews) {
        const card = document.getElementById("reviewTemplate").content.firstElementChild.cloneNode(true);
        card.querySelector(".review-author").textContent = review.username;
        card.querySelector(".review-stars").textContent = stars(review.rating);
        card.querySelector(".review-stars").setAttribute("aria-label", review.rating + " out of 5");
        card.querySelector(".review-text").textContent = review.text;
        card.querySelector(".review-date").textContent = review.created_at.slice(0, 10);
        list.appendChild(card);
    }
}

// Only a visitor of a past event who has not written a review sees the form
function setupReviewForm(event, user) {
    const note = document.getElementById("reviewNote");
    const form = document.getElementById("reviewForm");
    form.classList.add("hidden");

    if (!event.is_past) {
        note.textContent = "Reviews open after the event.";
    } else if (!user.logged_in) {
        note.innerHTML = '<a href="login.html?next=event-details.html?id=' + event.id + '">Log in</a> to write a review.';
    } else if (event.my_review) {
        note.textContent = "Thank you, you have already reviewed this event.";
    } else if (event.my_status !== "active") {
        note.textContent = "Only people who were registered can review this event.";
    } else {
        note.textContent = "";
        form.classList.remove("hidden");
    }
}

async function loadEvent() {
    let event;
    try {
        event = await sendRequest("/api/events/" + eventId);
    } catch (error) {
        const text = error.status === 404 ? "Sorry, this event does not exist." : "Could not load the event. " + error.message;
        showAlert(pageMessage, text, "warning");
        return null;
    }
    showEvent(event);
    showReviews(event);
    setupReviewForm(event, await accountReady);
    document.getElementById("eventArea").classList.remove("hidden");
    return event;
}

document.getElementById("reviewForm").addEventListener("submit", async function (submitEvent) {
    submitEvent.preventDefault();
    const message = document.getElementById("reviewMessage");
    const checked = document.querySelector("input[name=rating]:checked");
    const text = document.getElementById("reviewText").value.trim();

    if (checked === null) {
        showAlert(message, "Please choose a rating.", "danger");
        return;
    }
    if (text.length < 5) {
        showAlert(message, "Please write at least a few words.", "danger");
        return;
    }
    try {
        await sendRequest("/api/events/" + eventId + "/reviews", "POST", { rating: Number(checked.value), text: text });
    } catch (error) {
        showAlert(message, error.message, "danger");
        return;
    }
    this.reset();
    message.textContent = "";
    loadEvent();
});

// ---------- public API 1: Open-Meteo weather ----------

// The free forecast covers only the next 16 days. For an event in that
// window we show its own day; otherwise the weather in Almaty right now.
async function loadWeather(event) {
    const box = document.getElementById("weather");
    const eventDay = event.starts_at.slice(0, 10);
    const daysLeft = (new Date(eventDay) - new Date(new Date().toDateString())) / 86400000;
    const useForecast = daysLeft >= 0 && daysLeft < 16;

    const params = new URLSearchParams({
        latitude: ALMATY.latitude,
        longitude: ALMATY.longitude,
        timezone: "Asia/Almaty"
    });
    if (useForecast) {
        params.set("daily", "weather_code,temperature_2m_max,temperature_2m_min");
        params.set("start_date", eventDay);
        params.set("end_date", eventDay);
    } else {
        params.set("current", "temperature_2m,weather_code,wind_speed_10m");
    }

    let data;
    try {
        const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params);
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
        data = await response.json();
    } catch (error) {
        box.innerHTML = '<p class="muted">The weather service is not available right now.</p>';
        return;
    }

    let temperature, code, note;
    if (useForecast) {
        temperature = Math.round(data.daily.temperature_2m_max[0]) + "°";
        code = data.daily.weather_code[0];
        note = "Forecast for the event day (night: " + Math.round(data.daily.temperature_2m_min[0]) + "°C)";
    } else {
        temperature = Math.round(data.current.temperature_2m) + "°";
        code = data.current.weather_code;
        note = "Almaty right now, wind " + data.current.wind_speed_10m + " km/h. " +
            (event.is_past ? "" : "The forecast for the event day appears 16 days before it.");
    }

    box.textContent = "";
    const big = document.createElement("span");
    big.className = "weather-temp";
    big.textContent = temperature;
    const text = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = WEATHER_TEXT[code] || "Weather code " + code;
    const small = document.createElement("p");
    small.className = "muted";
    small.textContent = note;
    text.append(title, small);
    box.append(big, text);
}

// ---------- public API 2: iTunes songs of the artist ----------

async function loadTracks(event) {
    if (!event.artist) {
        return;   // sports events have no artist
    }
    const params = new URLSearchParams({ term: event.artist, entity: "song", limit: 10 });
    let data;
    try {
        const response = await fetch("https://itunes.apple.com/search?" + params);
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
        data = await response.json();
    } catch (error) {
        return;   // no music block, the rest of the page still works
    }

    // Search finds songs by similar names too: keep only this artist, 4 songs
    const wanted = event.artist.toLowerCase();
    const songs = data.results.filter(function (song) {
        return song.artistName.toLowerCase().includes(wanted) && song.previewUrl;
    }).slice(0, 4);
    if (songs.length === 0) {
        return;
    }

    const list = document.getElementById("tracks");
    for (const song of songs) {
        const item = document.createElement("li");
        item.className = "track";
        const cover = document.createElement("img");
        cover.src = song.artworkUrl60;
        cover.alt = song.collectionName + " cover";
        const name = document.createElement("strong");
        name.textContent = song.trackName;
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "none";
        audio.src = song.previewUrl;
        item.append(cover, name, audio);
        list.appendChild(item);
    }
    document.getElementById("musicPanel").classList.remove("hidden");
}

// ---------- start ----------

if (!eventId) {
    showAlert(pageMessage, "No event was chosen. Please open one from the event list.", "warning");
} else {
    loadEvent().then(function (event) {
        if (event !== null) {
            loadWeather(event);
            loadTracks(event);
        }
    });
}
