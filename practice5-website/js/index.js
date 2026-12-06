/* ===================================================================
   index.js - home page script
   Task 2: list every HTML tag used on the page in the console
   Task 3: replace the whole content of <main> with innerHTML
   Task 4: change fonts, colors and an image with JavaScript
   =================================================================== */

/* -------------------------------------------------------------------
   TASK 3 - Update the content of the page by clicking a button.
   The function is called from the onclick attribute of the button
   in index.html and rewrites the <main> element completely by
   assigning new HTML to its innerHTML property.
   ------------------------------------------------------------------- */
function changePageContent() {
    const main = document.getElementById('mainContent');

    // The whole content area is replaced with new markup.
    main.innerHTML = `
        <section class="hero mb-4">
            <h1 class="page-title">The page content has been replaced</h1>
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
                    browser parsed the new markup in its place. Because the change happens in the
                    DOM only, nothing was sent to the server and the page was not reloaded.
                </p>
                <p>
                    Reload the page in the browser (F5) to bring the original content back, or press
                    the button below to restyle what you see now.
                </p>
                <button class="btn btn-outline-primary" onclick="changeStyles()">Change Styles</button>
            </div>
            <div class="col-lg-6 text-center">
                <img id="demoImage" class="demo-image"
                     src="https://picsum.photos/id/1/640/400"
                     alt="New picture inserted by JavaScript">
            </div>
        </div>
    `;

    console.log('Task 3: the content of <main> was replaced through innerHTML.');
}

/* -------------------------------------------------------------------
   TASK 4 - Changing styles.
   Changes the font of every paragraph, the color of every heading
   and the source of the picture on the page.
   ------------------------------------------------------------------- */
function changeStyles() {
    // 1. New font for all paragraphs
    const paragraphs = document.querySelectorAll('p');
    paragraphs.forEach(function (paragraph) {
        paragraph.style.fontFamily = 'Georgia, serif';
        paragraph.style.fontSize = '1.05rem';
    });

    // 2. Dark blue color for all headings
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    headings.forEach(function (heading) {
        heading.style.color = '#1a237e';
    });

    // 3. A different image in the <img> element
    const image = document.getElementById('demoImage');
    if (image) {
        image.src = 'https://picsum.photos/id/48/640/400';
        image.alt = 'Picture replaced by JavaScript';
    }

    console.log('Task 4: fonts, heading colors and the image were changed.');
}

/* -------------------------------------------------------------------
   TASK 2 - Extract every tag used to build the page and print the
   tag names together with how many times each one occurs.
   Runs automatically once the DOM is ready.
   ------------------------------------------------------------------- */
function listPageTags() {
    // All elements of the document, in document order.
    const allElements = document.querySelectorAll('*');

    const tagNames = [];   // every tag name, with repetitions
    const counts = {};     // tag name -> how many times it appears

    allElements.forEach(function (element) {
        const tagName = element.tagName;   // already upper case, e.g. "DIV"
        tagNames.push(tagName);

        if (counts[tagName]) {
            counts[tagName] = counts[tagName] + 1;
        } else {
            counts[tagName] = 1;
        }
    });

    // Array of unique tag names, sorted alphabetically.
    const uniqueTags = [...new Set(tagNames)].sort();

    console.log('===== Task 2: tags used on this page =====');
    console.log('Total elements:', tagNames.length);
    console.log('Unique tags:', uniqueTags.length);
    console.log('Unique tag list:', uniqueTags);

    // Print every tag in the required "TAG_NAME: count" format.
    uniqueTags.forEach(function (tagName) {
        console.log(tagName + ': ' + counts[tagName]);
    });

    // The text content of each element, as asked in the assignment.
    console.log('===== Content of the tags =====');
    allElements.forEach(function (element) {
        const text = element.textContent.trim();
        console.log(element.tagName + ' -> ' + (text.length > 80 ? text.slice(0, 80) + '...' : text));
    });
}

// Run the tag extraction as soon as the page is loaded.
document.addEventListener('DOMContentLoaded', listPageTags);
