// Event page: event-details.html?id=1
// Shows the event from our database, the weather (Open-Meteo API),
// songs of the artist (iTunes Search API) and the reviews.

const eventId = new URLSearchParams(location.search).get("id");
const pageMessage = document.getElementById("pageMessage");
const ALMATY = { latitude: 43.24, longitude: 76.89 };

// Open-Meteo sends the weather as a number; these are the main ones
const WEATHER_TEXT = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Rain showers",
    82: "Heavy showers",
    85: "Snow showers",
    86: "Snow showers",
    95: "Thunderstorm"
};

function stars(rating) {
    return "★".repeat(rating) + "☆".repeat(5 - rating);
}

// ---------- the event ----------

function showEvent(event) {
    document.title = `Campus Events | ${event.title}`;

    const image = document.getElementById("eventImage");
    image.src = event.image;
    image.alt = `${event.title} poster`;

    setText("eventCategory", event.category);
    setText("eventTitle", event.title);
    setText("eventDescription", event.description);
    setText("eventDate", formatDate(event.starts_at));
    setText("eventDuration", `${event.duration} minutes`);
    setText("eventPrice", formatPrice(event.price));
    setText("eventSeats", `${event.seats_left} of ${event.capacity}`);

    if (event.age_limit > 0) {
        setText("eventAge", `${event.age_limit}+`);
    } else {
        setText("eventAge", "For everyone");
    }

    showPlace(event);
    showCountdown(event);
    showRating(event);
    showProgramme(event);
    showRegisterState(event);
}

function showPlace(event) {
    let place = event.place;
    if (event.address) {
        place = `${event.place}, ${event.address}`;
    }
    setText("eventPlace", place);

    const address = `${event.place}, ${event.address || "Almaty"}`;
    const mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address);
    document.getElementById("mapLink").href = mapUrl;
}

function showCountdown(event) {
    if (event.is_past) {
        return;
    }
    const countdown = document.getElementById("eventCountdown");
    countdown.textContent = countdownText(event.starts_at);
    countdown.classList.remove("hidden");
}

// "★★★★☆ 4.5 (2 reviews)", or nothing if there are no reviews yet
function showRating(event) {
    if (event.rating === null) {
        setText("eventRating", "");
        return;
    }
    const starsText = stars(Math.round(event.rating));
    const count = event.reviews.length;
    setText("eventRating", `${starsText} ${event.rating} (${count} reviews)`);
}

// The programme is stored as text: one line = one item of the list
function showProgramme(event) {
    const list = document.getElementById("programme");
    list.textContent = "";

    const lines = (event.programme || "").split("\n");
    for (const line of lines) {
        if (line.trim() === "") {
            continue;
        }
        const item = document.createElement("li");
        item.textContent = line.trim();
        list.appendChild(item);
    }
}

// The Register button depends on the date, free places and the user
function showRegisterState(event) {
    const button = document.getElementById("registerButton");
    const status = document.getElementById("registerStatus");
    button.href = `register.html?event=${event.id}`;
    button.classList.remove("hidden");
    status.textContent = "";

    if (event.is_past) {
        button.classList.add("hidden");
        if (event.my_status === "active") {
            status.textContent = "You visited this event.";
        } else {
            status.textContent = "This event has taken place.";
        }
    } else if (event.my_status === "active") {
        button.classList.add("hidden");
        status.innerHTML = 'You are registered. <a href="profile.html">See my events</a>';
    } else if (event.seats_left <= 0) {
        button.classList.add("hidden");
        status.textContent = "Sorry, no free places left.";
    }
}

// ---------- reviews ----------

function makeReviewCard(review) {
    const template = document.getElementById("reviewTemplate");
    const card = template.content.firstElementChild.cloneNode(true);

    const starsBox = card.querySelector(".review-stars");
    starsBox.textContent = stars(review.rating);
    starsBox.setAttribute("aria-label", `${review.rating} out of 5`);

    card.querySelector(".review-author").textContent = review.username;
    card.querySelector(".review-text").textContent = review.text;
    card.querySelector(".review-date").textContent = review.created_at.slice(0, 10);
    return card;
}

function showReviews(event) {
    const list = document.getElementById("reviewList");
    list.textContent = "";

    if (event.reviews.length === 0) {
        list.innerHTML = '<p class="muted">No reviews yet.</p>';
        return;
    }
    for (const review of event.reviews) {
        list.appendChild(makeReviewCard(review));
    }
}

// Only a visitor of a past event who has not written a review sees the form
function setupReviewForm(event, user) {
    const note = document.getElementById("reviewNote");
    const form = document.getElementById("reviewForm");
    form.classList.add("hidden");
    note.textContent = "";

    if (!event.is_past) {
        note.textContent = "Reviews open after the event.";
    } else if (!user.logged_in) {
        const loginUrl = `login.html?next=event-details.html?id=${event.id}`;
        note.innerHTML = `<a href="${loginUrl}">Log in</a> to write a review.`;
    } else if (event.my_review) {
        note.textContent = "Thank you, you have already reviewed this event.";
    } else if (event.my_status !== "active") {
        note.textContent = "Only people who were registered can review this event.";
    } else {
        form.classList.remove("hidden");
    }
}

async function loadEvent() {
    let event;
    try {
        event = await sendRequest(`/api/events/${eventId}`);
    } catch (error) {
        if (error.status === 404) {
            showAlert(pageMessage, "Sorry, this event does not exist.", "warning");
        } else {
            showAlert(pageMessage, `Could not load the event. ${error.message}`, "warning");
        }
        return null;
    }

    const user = await accountReady;
    showEvent(event);
    showReviews(event);
    setupReviewForm(event, user);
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

    const review = {
        rating: Number(checked.value),
        text: text
    };
    try {
        await sendRequest(`/api/events/${eventId}/reviews`, "POST", review);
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
    const daysLeft = daysUntil(event.starts_at);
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
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        data = await response.json();
    } catch (error) {
        box.innerHTML = '<p class="muted">The weather service is not available right now.</p>';
        return;
    }

    let temperature;
    let code;
    let note;
    if (useForecast) {
        const nightTemperature = Math.round(data.daily.temperature_2m_min[0]);
        temperature = Math.round(data.daily.temperature_2m_max[0]);
        code = data.daily.weather_code[0];
        note = `Forecast for the event day (night: ${nightTemperature}°C)`;
    } else {
        temperature = Math.round(data.current.temperature_2m);
        code = data.current.weather_code;
        note = `Almaty right now, wind ${data.current.wind_speed_10m} km/h.`;
        if (!event.is_past) {
            note += " The forecast for the event day appears 16 days before it.";
        }
    }

    showWeather(box, temperature, WEATHER_TEXT[code] || `Weather code ${code}`, note);
}

function showWeather(box, temperature, title, note) {
    const big = document.createElement("span");
    big.className = "weather-temp";
    big.textContent = `${temperature}°`;

    const titleBox = document.createElement("strong");
    titleBox.textContent = title;

    const noteBox = document.createElement("p");
    noteBox.className = "muted";
    noteBox.textContent = note;

    const text = document.createElement("div");
    text.append(titleBox, noteBox);

    box.textContent = "";
    box.append(big, text);
}

// ---------- public API 2: iTunes songs of the artist ----------

async function loadTracks(event) {
    if (!event.artist) {
        return;   // sports events have no artist
    }

    const params = new URLSearchParams({
        term: event.artist,
        entity: "song",
        limit: 10
    });

    let data;
    try {
        const response = await fetch(`https://itunes.apple.com/search?${params}`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        data = await response.json();
    } catch (error) {
        return;   // no music block, the rest of the page still works
    }

    // Search finds songs with similar names too: keep only this artist, 4 songs
    const wanted = event.artist.toLowerCase();
    const songs = data.results.filter(function (song) {
        const sameArtist = song.artistName.toLowerCase().includes(wanted);
        return sameArtist && song.previewUrl;
    }).slice(0, 4);

    if (songs.length === 0) {
        return;
    }

    const list = document.getElementById("tracks");
    for (const song of songs) {
        list.appendChild(makeTrack(song));
    }
    document.getElementById("musicPanel").classList.remove("hidden");
}

// Only one song plays at a time: starting a track pauses the others
function stopOtherTracks(event) {
    const allTracks = document.querySelectorAll("#tracks audio");
    for (const audio of allTracks) {
        if (audio !== event.target) {
            audio.pause();
        }
    }
}

function makeTrack(song) {
    const cover = document.createElement("img");
    cover.src = song.artworkUrl60;
    cover.alt = `${song.collectionName} cover`;

    const name = document.createElement("strong");
    name.textContent = song.trackName;

    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "none";
    audio.src = song.previewUrl;
    audio.addEventListener("play", stopOtherTracks);

    const item = document.createElement("li");
    item.className = "track";
    item.append(cover, name, audio);
    return item;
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
