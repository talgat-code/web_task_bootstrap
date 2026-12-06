// Task 2
function showAllTags() {
    const elements = document.querySelectorAll("*");

    for (const element of elements) {
        console.log(element.tagName + ": " + element.textContent);
    }

    const tagCount = document.getElementById("tagCount");
    tagCount.textContent = "Found " + elements.length + " elements. See the console (F12).";
}

// Task 3
function changePageContent() {
    const main = document.getElementById("main-content");

    main.innerHTML = `
        <section class="mb-5 p-4 border-start border-4 bg-warning bg-opacity-10 border-warning-subtle">
            <h1 class="fw-bold text-success-emphasis">The page content has been replaced</h1>
            <p>
                This heading and this paragraph did not exist a moment ago. They were created by the
                function changePageContent(), which assigned a new HTML string to the innerHTML
                property of the main element.
            </p>
            <button type="button" class="btn btn-success" onclick="location.reload()">Restore Page</button>
        </section>
    `;
}

// Task 4
function changeFont() {
    const paragraphs = document.querySelectorAll("p");

    for (const paragraph of paragraphs) {
        paragraph.style.fontFamily = "Georgia, serif";
        paragraph.style.fontSize = "1.1rem";
    }
}

// Task 4
function changeColor() {
    const headings = document.querySelectorAll("h1, h2, h3");

    for (const heading of headings) {
        heading.style.setProperty("color", "#1a237e", "important");
    }
}

// Task 4
function changeImage() {
    const image = document.getElementById("demoImage");
    image.src = "assets/images/dora.jpg";
    image.alt = "Dora concert poster";
}

// Task 4
function resetStyles() {
    const paragraphs = document.querySelectorAll("p");

    for (const paragraph of paragraphs) {
        paragraph.style.fontFamily = "";
        paragraph.style.fontSize = "";
    }

    const headings = document.querySelectorAll("h1, h2, h3");

    for (const heading of headings) {
        heading.style.removeProperty("color");
    }

    const image = document.getElementById("demoImage");
    image.src = "assets/images/tyomny-prince.webp";
    image.alt = "Tyomny Prince concert poster";
}
