// Admin panel: CRUD for every table described in admin_api.py (TABLES).
// The forms are built from that description, so one script serves all 5 tables.

let schema = {};          // the table descriptions from GET /api/admin/schema
let currentTable = "";
let editingId = null;     // null = the form creates a new row
let rows = [];            // the rows of the current table

const message = document.getElementById("adminMessage");
const formMessage = document.getElementById("formMessage");
const rowForm = document.getElementById("rowForm");

// Long texts are cut in the table so every row stays one line
function shortText(value) {
    if (value === null || value === undefined) {
        return "";
    }
    const text = String(value);
    if (text.length > 40) {
        return `${text.slice(0, 40)}...`;
    }
    return text;
}

// ---------- tabs and table ----------

function showTabs() {
    const tabs = document.getElementById("tableTabs");
    for (const name of Object.keys(schema)) {
        const item = document.createElement("li");
        item.className = "nav-item";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "nav-link text-success-emphasis";
        button.dataset.table = name;
        button.textContent = schema[name].title;
        item.appendChild(button);
        tabs.appendChild(item);
    }
    tabs.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-table]");
        if (button !== null) {
            openTable(button.dataset.table);
        }
    });
}

async function openTable(name) {
    currentTable = name;
    for (const button of document.querySelectorAll("#tableTabs button")) {
        button.classList.toggle("active", button.dataset.table === name);
    }
    document.getElementById("tableTitle").textContent = schema[name].title;
    await buildForm();
    await loadRows();
}

async function loadRows() {
    try {
        rows = await sendRequest(`/api/admin/${currentTable}`);
    } catch (error) {
        showAlert(message, error.message, "danger");
        return;
    }
    showRows();
}

function showRows() {
    // The table shows the id and the first 5 columns; the form shows all of them
    const columns = ["id"].concat(Object.keys(schema[currentTable].columns)
        .filter(function (name) { return name !== "password"; })
        .slice(0, 5));

    const head = document.getElementById("tableHead");
    head.textContent = "";
    const headRow = document.createElement("tr");
    for (const name of columns.concat([""])) {
        const cell = document.createElement("th");
        cell.scope = "col";
        cell.textContent = name;
        headRow.appendChild(cell);
    }
    head.appendChild(headRow);

    const body = document.getElementById("tableBody");
    body.textContent = "";
    for (const row of rows) {
        const tableRow = document.createElement("tr");
        for (const name of columns) {
            const cell = document.createElement("td");
            cell.textContent = shortText(row[name]);
            tableRow.appendChild(cell);
        }
        const actions = document.createElement("td");
        actions.className = "text-nowrap";
        actions.innerHTML = `
            <button type="button" class="btn btn-sm btn-outline-success me-1" data-action="edit">
                Edit
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete">
                Delete
            </button>`;
        tableRow.dataset.id = row.id;
        tableRow.appendChild(actions);
        body.appendChild(tableRow);
    }
}

// One listener for all Edit and Delete buttons of the table
document.getElementById("tableBody").addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (button === null) {
        return;
    }
    const id = Number(button.closest("tr").dataset.id);
    if (button.dataset.action === "edit") {
        startEdit(id);
    } else {
        deleteRow(id);
    }
});

async function deleteRow(id) {
    if (!confirm(`Delete row ${id} from ${currentTable}?`)) {
        return;
    }
    try {
        await sendRequest(`/api/admin/${currentTable}/${id}`, "DELETE");
    } catch (error) {
        showAlert(message, error.message, "danger");
        return;
    }
    showAlert(message, `Row ${id} was deleted.`, "success");
    if (editingId === id) {
        resetForm();
    }
    loadRows();
}

// ---------- form ----------

// Makes one input for a column, depending on its type
async function makeInput(name, column) {
    let input;
    if (column.type === "longtext") {
        input = document.createElement("textarea");
        input.rows = 3;
        input.className = "form-control";
    } else if (column.type === "choice" || column.type === "ref") {
        input = document.createElement("select");
        input.className = "form-select";
        input.appendChild(new Option("Choose...", ""));
        if (column.type === "choice") {
            for (const choice of column.choices) {
                input.appendChild(new Option(choice, choice));
            }
        } else {
            // A foreign key: offer the rows of the other table by name
            const rows = await sendRequest(`/api/admin/${column.table}`);
            for (const row of rows) {
                const label = `${row.id} - ${row[column.label]}`;
                input.appendChild(new Option(label, row.id));
            }
        }
    } else {
        input = document.createElement("input");
        input.className = "form-control";
        input.type = { int: "number", password: "password" }[column.type] || "text";
        if (column.type === "datetime") {
            input.placeholder = "2027-07-25 19:00";
        }
    }
    input.id = `field-${name}`;
    input.name = name;
    return input;
}

async function buildForm() {
    const fields = document.getElementById("formFields");
    fields.textContent = "";
    for (const [name, column] of Object.entries(schema[currentTable].columns)) {
        const label = document.createElement("label");
        label.className = "form-label mb-1";
        label.htmlFor = `field-${name}`;
        label.textContent = name + (column.required ? " *" : "");

        const input = await makeInput(name, column);
        const wrapper = document.createElement("div");
        wrapper.className = "mb-3";
        wrapper.append(label, input);
        fields.appendChild(wrapper);
    }
    resetForm();
}

function resetForm() {
    editingId = null;
    rowForm.reset();
    formMessage.textContent = "";
    const title = schema[currentTable].title;
    document.getElementById("formTitle").textContent = `New row in ${title}`;
    for (const input of rowForm.querySelectorAll(".is-invalid")) {
        input.classList.remove("is-invalid");
    }
    const password = document.getElementById("field-password");
    if (password !== null) {
        password.placeholder = "";
    }
}

function startEdit(id) {
    resetForm();
    editingId = id;
    document.getElementById("formTitle").textContent = `Edit row ${id}`;
    const row = rows.find(function (item) { return item.id === id; });
    for (const name of Object.keys(schema[currentTable].columns)) {
        const input = document.getElementById(`field-${name}`);
        if (name === "password") {
            input.placeholder = "leave empty to keep the old password";
        } else {
            input.value = row[name] === null ? "" : row[name];
        }
    }
    rowForm.scrollIntoView({ behavior: "smooth" });
}

rowForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    const data = {};
    for (const name of Object.keys(schema[currentTable].columns)) {
        data[name] = document.getElementById(`field-${name}`).value;
    }

    let url = `/api/admin/${currentTable}`;
    let method = "POST";
    if (editingId !== null) {
        url += `/${editingId}`;
        method = "PUT";
    }

    try {
        await sendRequest(url, method, data);
    } catch (error) {
        showAlert(formMessage, error.message, "danger");
        if (error.field) {
            document.getElementById(`field-${error.field}`).classList.add("is-invalid");
        }
        return;
    }
    if (editingId === null) {
        showAlert(message, "The row was created.", "success");
    } else {
        showAlert(message, `Row ${editingId} was saved.`, "success");
    }
    resetForm();
    loadRows();
});

document.getElementById("cancelEditBtn").addEventListener("click", resetForm);
document.getElementById("newRowBtn").addEventListener("click", resetForm);

// ---------- start ----------

accountReady.then(async function (user) {
    if (!user.logged_in || user.role !== "admin") {
        const text = "This page is only for administrators. Please log in as admin.";
        showAlert(message, text, "warning");
        return;
    }
    try {
        schema = await sendRequest("/api/admin/schema");
    } catch (error) {
        showAlert(message, error.message, "danger");
        return;
    }
    document.getElementById("adminArea").classList.remove("d-none");
    showTabs();
    openTable("events");
});
