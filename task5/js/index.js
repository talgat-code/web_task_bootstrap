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
    const main = document.getElementById("mainContent");

    main.innerHTML = `
        <section class="bg-white rounded-3 shadow-sm p-4 p-md-5 mb-4">
            <h1 class="fw-bold">The page content has been replaced</h1>
            <p class="lead">
                This heading, these paragraphs and the picture below did not exist a moment ago.
                They were created by the function <code>changePageContent()</code>, which assigned
                a new HTML string to the <code>innerHTML</code> property of the
                <code>&lt;main&gt;</code> element.
            </p>
        </section>

        <div class="row g-4 align-items-center">
            <div class="col-lg-6">
                <h2>How it works</h2>
                <p>
                    Every element inside <code>&lt;main&gt;</code> was removed from the DOM and the
                    browser parsed the new markup in its place. Nothing was sent to the server
                    and the page was not reloaded.
                </p>
                <p>
                    Reload the page (F5) to bring the original content back, or press
                    the button below to restyle what you see now.
                </p>
                <button class="btn btn-outline-primary" onclick="changeStyles()">Change Styles</button>
            </div>
            <div class="col-lg-6 text-center">
                <img id="demoImage" class="img-fluid rounded-3 shadow"
                     src="https://picsum.photos/id/1/640/400"
                     alt="New picture inserted by JavaScript">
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
        heading.style.color = "#1a237e";
    }

    const image = document.getElementById("demoImage");

    if (image !== null) {
        image.src = "https://picsum.photos/id/48/640/400";
        image.alt = "Picture replaced by JavaScript";
    }
}
