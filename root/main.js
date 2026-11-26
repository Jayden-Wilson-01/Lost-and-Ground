const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".Navlinks");
const navbar = document.querySelector(".custom-navbar");

function closeMenu() {
    menuToggle.classList.remove("active");
    navLinks.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", function () {
    menuToggle.classList.toggle("active");
    navLinks.classList.toggle("active");

    const menuOpen = navLinks.classList.contains("active");

    menuToggle.setAttribute("aria-expanded", menuOpen);
});

document.addEventListener("click", function (event) {
    if (!navbar.contains(event.target)) {
        closeMenu();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        const menuWasOpen = navLinks.classList.contains("active");

        closeMenu();

        if (menuWasOpen) {
            menuToggle.focus();
        }
    }
});

window.addEventListener("resize", function () {
    if (window.innerWidth >= 1200) {
        closeMenu();
    }
});


const sectionLinks = document.querySelectorAll('a[href^="#"]');

const scrollDuration = 900;

let scrollAnimation;

function stopScrolling() {
    cancelAnimationFrame(scrollAnimation);
}

sectionLinks.forEach(function (link) {
    link.addEventListener("click", function (event) {
        const sectionId = link.getAttribute("href").substring(1);
        const section = document.getElementById(sectionId);

        if (!section) {
            return;
        }

        event.preventDefault();
        closeMenu();
        stopScrolling();

        scrollAnimation = requestAnimationFrame(function () {
            const startPosition = window.scrollY;

            const targetPosition =
                section.getBoundingClientRect().top +
                window.scrollY -
                navbar.offsetHeight -
                16;

            const maximumScroll =
                document.documentElement.scrollHeight -
                window.innerHeight;

            const endPosition = Math.max(
                0,
                Math.min(targetPosition, maximumScroll)
            );

            const distance = endPosition - startPosition;
            const startTime = performance.now();

            const reduceMotion = window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches;

            if (reduceMotion) {
                window.scrollTo({
                    top: endPosition,
                    behavior: "instant"
                });

                return;
            }

            function animateScroll(currentTime) {
                const elapsed = currentTime - startTime;

                const progress = Math.min(
                    elapsed / scrollDuration,
                    1
                );

                const easing =
                    (1 - Math.cos(Math.PI * progress)) / 2;

                window.scrollTo({
                    top: startPosition + distance * easing,
                    behavior: "instant"
                });

                if (progress < 1) {
                    scrollAnimation = requestAnimationFrame(
                        animateScroll
                    );
                }
            }

            scrollAnimation = requestAnimationFrame(animateScroll);
        });
    });
});

window.addEventListener("wheel", stopScrolling, {
    passive: true
});

window.addEventListener("touchstart", stopScrolling, {
    passive: true
});

document.addEventListener("keydown", function (event) {
    const scrollKeys = [
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        " ",
        "Escape"
    ];

    if (scrollKeys.includes(event.key)) {
        stopScrolling();
    }
});


const thumbnails = document.querySelectorAll(".Product .thumbnail");
const mainProduct = document.querySelector(".Product .main-product");

thumbnails.forEach(function (thumbnail) {
    thumbnail.setAttribute(
        "aria-pressed",
        thumbnail.classList.contains("selected")
    );

    thumbnail.addEventListener("click", function () {
        const image = thumbnail.querySelector("img");

        mainProduct.src = image.src;
        mainProduct.alt = image.alt;

        thumbnails.forEach(function (item) {
            item.classList.remove("selected");
            item.setAttribute("aria-pressed", "false");
        });

        thumbnail.classList.add("selected");
        thumbnail.setAttribute("aria-pressed", "true");
    });
});


const quantityInput = document.getElementById("quantity");

// Only run on pages that have the product section (not login / sign up)
if (quantityInput) {
    const decreaseButton = document.querySelector(
        ".Product .quantity-box button:first-child"
    );

    const increaseButton = document.querySelector(
        ".Product .quantity-box button:last-child"
    );

    const priceText = document.querySelector(".Product .product-price p");

    let unitPrice = "9.99";
    const minimumQuantity = Number(quantityInput.min) || 1;
    const maximumQuantity = Number(quantityInput.max) || 99;

    priceText.setAttribute("aria-live", "polite");

    function getQuantity() {
        let quantity = Number(quantityInput.value);

        if (!Number.isFinite(quantity)) {
            quantity = minimumQuantity;
        }

        quantity = Math.floor(quantity);

        return Math.min(
            maximumQuantity,
            Math.max(minimumQuantity, quantity)
        );
    }

    function updatePrice(quantity) {
        const totalPrice = unitPrice * quantity;

        priceText.textContent = totalPrice.toLocaleString("en-GB", {
            style: "currency",
            currency: "GBP"
        });

        decreaseButton.disabled = quantity <= minimumQuantity;
        increaseButton.disabled = quantity >= maximumQuantity;
    }

    function updateProduct() {
        const quantity = getQuantity();

        quantityInput.value = quantity;

        updatePrice(quantity);
    }

    decreaseButton.addEventListener("click", function () {
        quantityInput.value = getQuantity() - 1;

        updateProduct();
    });

    increaseButton.addEventListener("click", function () {
        quantityInput.value = getQuantity() + 1;

        updateProduct();
    });

    quantityInput.addEventListener("input", function () {
        if (quantityInput.value === "") {
            return;
        }

        updatePrice(getQuantity());
    });

    quantityInput.addEventListener("change", function () {
        updateProduct();
    });

    updateProduct();

    // Use the real price and stock from the back end
    const stockLabel = document.querySelector(".Product .stock");

    api("/products/1").then(function (product) {
        unitPrice = Number(product.price); // display only; the back end calculates the real totals

        if (stockLabel) {
            stockLabel.textContent = product.stock > 0 ? "In Stock" : "Out of Stock";
        }

        updateProduct();
    }).catch(function () {
        // back end offline keeps the default price
    });
}

