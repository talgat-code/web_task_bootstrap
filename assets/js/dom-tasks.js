// Task 2
function listPageTags() {
    const elements = document.querySelectorAll("*");

    for (const element of elements) {
        console.log(element.tagName + ": " + element.textContent);
    }
}

listPageTags();

// Task 3
function changePageContent() {
    const main = document.getElementById("main-content");

    main.innerHTML = `
        <section class="mb-5 p-4 border-start border-4 bg-warning bg-opacity-10 border-warning-subtle">
            <h1 class="fw-bold text-success-emphasis">The page content has been replaced</h1>
            <p>
                This heading, these paragraphs and the picture below did not exist a moment ago.
                They were created by the function changePageContent(), which assigned a new HTML
                string to the innerHTML property of the main element.
            </p>
        </section>

        <div class="row g-4 align-items-center">
            <div class="col-12 col-lg-6">
                <h2 class="fw-bold fs-4 text-success-emphasis mb-3">How it works</h2>
                <p>
                    Every element inside the main element was removed from the DOM and the browser
                    parsed the new markup in its place. Nothing was sent to the server and the page
                    was not reloaded.
                </p>
                <p>Reload the page (F5) to bring the original content back, or press the button below to restyle it.</p>
                <button type="button" class="btn btn-outline-success" onclick="changeStyles()">Change Styles</button>
            </div>
            <div class="col-12 col-lg-6 text-center">
                <img id="demoImage" class="img-fluid rounded-3 shadow" src="https://picsum.photos/id/1/640/400" alt="New picture inserted by JavaScript">
            </div>
        </div>
    `;
}

// Task 4
function changeStyles() {
    const paragraphs = document.querySelectorAll("p");

    for (const paragraph of paragraphs) {
        paragraph.style.fontFamily = "Georgia, serif";
        paragraph.style.fontSize = "1.05rem";
    }

    const headings = document.querySelectorAll("h1, h2, h3");

    for (const heading of headings) {
        heading.style.setProperty("color", "#1a237e", "important");
    }

    const image = document.getElementById("demoImage");

    if (image !== null) {
        image.src = "https://picsum.photos/id/48/640/400";
        image.alt = "Picture replaced by JavaScript";
    }
}
