// Confirmation page: confirmation.html?id=7 shows registration number 7
async function showConfirmation() {
    const message = document.getElementById("confirmMessage");
    const id = Number(new URLSearchParams(location.search).get("id"));

    let registrations;
    try {
        registrations = await sendRequest("/api/my/registrations");
    } catch (error) {
        showAlert(message, "Could not load the registration. " + error.message, "warning");
        return;
    }

    const registration = registrations.find(function (item) {
        return item.id === id;
    });
    if (registration === undefined) {
        showAlert(message, "Registration not found. Please check your profile.", "warning");
        return;
    }

    document.getElementById("confirmEvent").textContent = registration.title;
    document.getElementById("confirmDate").textContent = formatDate(registration.starts_at);
    document.getElementById("confirmPlace").textContent = registration.place;
    document.getElementById("confirmNumber").textContent = "#" + registration.id;
    document.getElementById("confirmDetails").classList.remove("d-none");
}

showConfirmation();
