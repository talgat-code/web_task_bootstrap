function updateHeader() {
    const accountLink = document.getElementById("accountLink");

    if (accountLink === null) {
        return;
    }

    const savedData = localStorage.getItem("userData");

    if (savedData === null) {
        accountLink.textContent = "Create Account";
    } else {
        const userData = JSON.parse(savedData);
        accountLink.textContent = "Hi, " + userData.username;
    }
}

updateHeader();
