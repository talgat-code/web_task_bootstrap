// Every request to our Flask API goes through sendRequest().
// It turns the answer into an object or throws an Error with a clear text.
//   sendRequest("/api/events")                         -> GET
//   sendRequest("/api/auth/login", "POST", {email, password})
async function sendRequest(url, method = "GET", data = null) {
    const options = { method: method, headers: { "Accept": "application/json" } };

    if (method !== "GET") {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(data || {});
    }

    let response;
    try {
        response = await fetch(url, options);
    } catch (networkError) {
        throw new Error("The server cannot be reached. Is app.py running?");
    }

    let result;
    try {
        result = await response.json();
    } catch (parseError) {
        throw new Error(`Unexpected answer from the server (status ${response.status}).`);
    }

    if (!response.ok) {
        const text = result.error || `Request failed (status ${response.status}).`;
        const problem = new Error(text);
        problem.status = response.status;
        problem.field = result.field;
        throw problem;
    }
    return result;
}

// Shows a Bootstrap alert inside a container
function showAlert(container, text, type) {
    container.textContent = "";
    const alert = document.createElement("div");
    alert.className = `alert alert-${type} mb-0`;
    alert.setAttribute("role", type === "danger" ? "alert" : "status");
    alert.textContent = text;
    container.appendChild(alert);
}

// Puts text into the element with this id
function setText(id, text) {
    document.getElementById(id).textContent = text;
}

// "2027-07-25 19:00" -> "25 July 2027, 19:00"
function formatDate(text) {
    const [day, time] = text.split(" ");
    const date = new Date(`${day}T00:00`);
    const dayText = date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
    return `${dayText}, ${time}`;
}

// "2027-07-25 19:00" -> how many days are left until that day (0 = today)
function daysUntil(text) {
    const eventDay = new Date(`${text.split(" ")[0]}T00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((eventDay - today) / 86400000);
}

// Text for a countdown badge: "Today", "Tomorrow", "In 12 days"
function countdownText(text) {
    const days = daysUntil(text);
    if (days === 0) {
        return "Today";
    }
    if (days === 1) {
        return "Tomorrow";
    }
    return `In ${days} days`;
}

function formatPrice(price) {
    if (price === null) {
        return "Price to be announced";
    }
    if (price === 0) {
        return "Free entry";
    }
    return `${price.toLocaleString("ru-RU")} ₸`;
}
