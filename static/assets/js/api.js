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
        throw new Error("Unexpected answer from the server (status " + response.status + ").");
    }

    if (!response.ok) {
        const problem = new Error(result.error || "Request failed (status " + response.status + ").");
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
    alert.className = "alert alert-" + type + " mb-0";
    alert.setAttribute("role", type === "danger" ? "alert" : "status");
    alert.textContent = text;
    container.appendChild(alert);
}

// "2027-07-25 19:00" -> "25 July 2027, 19:00"
function formatDate(text) {
    const [day, time] = text.split(" ");
    const date = new Date(day + "T00:00");
    const dayText = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    return dayText + ", " + time;
}

function formatPrice(price) {
    if (price === null) {
        return "Price to be announced";
    }
    if (price === 0) {
        return "Free entry";
    }
    return price.toLocaleString("ru-RU") + " ₸";
}
