// Header of every page: shows who is logged in and the Admin link.
// Other scripts can wait for the account with: const user = await accountReady;

async function loadAccount() {
    const accountLink = document.getElementById("accountLink");
    const adminItem = document.getElementById("adminItem");

    let user = { logged_in: false };
    try {
        user = await sendRequest("/api/auth/me");
    } catch (error) {
        // The page still works for a guest if the server did not answer
    }

    if (user.logged_in) {
        accountLink.textContent = "Hi, " + user.username;
    } else {
        accountLink.textContent = "Create Account";
    }
    if (adminItem !== null) {
        adminItem.classList.toggle("d-none", user.role !== "admin");
    }
    return user;
}

const accountReady = loadAccount();
