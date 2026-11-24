/* ==========================================================================

   
   FYI - PROTOTYPE ONLY: the basket is saved in this browser's localStorage.
   ========================================================================== */

(function () {
    "use strict";

    const PRODUCT = {
        id: "coffee-face-scrub",
        name: "Coffee Face Scrub",
        size: "120 ml",
        price: 40,
        image: "imgs/product.png"
    };

    const MAX_QUANTITY = 99;
    const GUEST_KEY = "lg-basket-guest";
    const SESSION_KEY = "lg-session";

    /* ---------- Storage ---------- */

    function readJSON(storage, key, fallback) {
        try {
            const value = JSON.parse(storage.getItem(key));
            return value === null ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function writeJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            // storage unavailable
        }
    }

    function getSession() {
        return readJSON(sessionStorage, SESSION_KEY, null) ||
            readJSON(localStorage, SESSION_KEY, null);
    }

    function basketKey() {
        const session = getSession();
        return session ? "lg-basket-" + session.email : GUEST_KEY;
    }

    function getBasket() {
        return readJSON(localStorage, basketKey(), {});
    }

    function saveBasket(basket) {
        writeJSON(basketKey(), basket);
        render();
    }

    // Move a guest basket into the account basket after logging in
    function mergeGuestBasket() {
        const session = getSession();
        const guest = readJSON(localStorage, GUEST_KEY, {});

        if (!session || Object.keys(guest).length === 0) {
            return;
        }

        const basket = getBasket();

        Object.keys(guest).forEach(function (id) {
            basket[id] = Math.min(MAX_QUANTITY, (basket[id] || 0) + guest[id]);
        });

        writeJSON(basketKey(), basket);
        localStorage.removeItem(GUEST_KEY);
    }

    function countItems(basket) {
        return Object.values(basket).reduce(function (total, qty) {
            return total + qty;
        }, 0);
    }

    function formatPrice(amount) {
        return amount.toLocaleString("en-GB", { style: "currency", currency: "GBP" });
    }

    /* ---------- Basket actions ---------- */

    function addItem(id, quantity) {
        const basket = getBasket();
        basket[id] = Math.min(MAX_QUANTITY, (basket[id] || 0) + quantity);
        saveBasket(basket);
    }

    function setQuantity(id, quantity) {
        const basket = getBasket();

        if (quantity <= 0) {
            delete basket[id];
        } else {
            basket[id] = Math.min(MAX_QUANTITY, quantity);
        }

        saveBasket(basket);
    }

    /* ---------- Drawer markup (added to every page) ---------- */

    document.body.insertAdjacentHTML("beforeend", `
        <div class="offcanvas offcanvas-end basket-drawer" tabindex="-1" id="basket-drawer" aria-labelledby="basket-title">
            <div class="offcanvas-header">
                <h2 class="offcanvas-title" id="basket-title">Your basket</h2>
                <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close basket"></button>
            </div>
            <div class="offcanvas-body">
                <p class="basket-added" id="basket-added" role="status" hidden></p>
                <div id="basket-items"></div>
                <div class="basket-empty" id="basket-empty">
                    <i class="fa fa-shopping-bag" aria-hidden="true"></i>
                    <p>Your basket is empty.</p>
                    <a href="index.html#product" class="basket-checkout outline" data-close-basket>Explore Product</a>
                </div>
            </div>
            <div class="basket-footer" id="basket-footer">
                <div class="basket-total">
                    <span>Subtotal</span>
                    <strong id="basket-subtotal">£0.00</strong>
                </div>
                <p class="basket-note">Delivery calculated at checkout.</p>
                <button type="button" class="basket-checkout" id="basket-checkout">Checkout</button>
                <p class="basket-message" id="basket-message" role="status" hidden></p>
            </div>
        </div>
    `);

    const drawer = document.getElementById("basket-drawer");
    const itemsList = document.getElementById("basket-items");
    const emptyState = document.getElementById("basket-empty");
    const footer = document.getElementById("basket-footer");
    const subtotal = document.getElementById("basket-subtotal");
    const addedMessage = document.getElementById("basket-added");
    const checkoutMessage = document.getElementById("basket-message");
    const bagLinks = document.querySelectorAll('.otherlinks a[href="#basket"]');

    function openDrawer() {
        if (window.bootstrap) {
            bootstrap.Offcanvas.getOrCreateInstance(drawer).show();
        }
    }

    function closeDrawer() {
        if (window.bootstrap) {
            bootstrap.Offcanvas.getOrCreateInstance(drawer).hide();
        }
    }

    /* ---------- Render ---------- */

    function render() {
        const basket = getBasket();
        const count = countItems(basket);
        const quantity = basket[PRODUCT.id] || 0;

        // Count badge on the bag icon
        bagLinks.forEach(function (link) {
            let badge = link.querySelector(".basket-count");

            if (!badge) {
                badge = document.createElement("span");
                badge.className = "basket-count";
                badge.setAttribute("aria-hidden", "true");
                link.appendChild(badge);
            }

            badge.textContent = count > 99 ? "99+" : count;
            badge.hidden = count === 0;
            link.setAttribute("aria-label", "Shopping bag, " + count + (count === 1 ? " item" : " items"));
        });

        // Items
        if (quantity > 0) {
            itemsList.innerHTML = `
                <div class="basket-item">
                    <img src="${PRODUCT.image}" alt="">
                    <div class="basket-item-info">
                        <h3>${PRODUCT.name}</h3>
                        <p>${PRODUCT.size} · ${formatPrice(PRODUCT.price)} each</p>
                        <div class="basket-item-actions">
                            <div class="basket-qty">
                                <button type="button" data-change="-1" aria-label="Decrease quantity"${quantity <= 1 ? " disabled" : ""}>−</button>
                                <span aria-live="polite" aria-label="Quantity ${quantity}">${quantity}</span>
                                <button type="button" data-change="1" aria-label="Increase quantity"${quantity >= MAX_QUANTITY ? " disabled" : ""}>+</button>
                            </div>
                            <button type="button" class="basket-remove" data-remove>Remove</button>
                        </div>
                    </div>
                    <strong class="basket-line-total">${formatPrice(PRODUCT.price * quantity)}</strong>
                </div>`;
        } else {
            itemsList.innerHTML = "";
        }

        emptyState.hidden = count > 0;
        footer.hidden = count === 0;
        subtotal.textContent = formatPrice(PRODUCT.price * quantity);
    }

    /* ---------- Events ---------- */

    // Bag icon opens the drawer
    bagLinks.forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            addedMessage.hidden = true;
            checkoutMessage.hidden = true;
            openDrawer();
        });
    });

    // + / − / remove inside the drawer
    itemsList.addEventListener("click", function (event) {
        const current = getBasket()[PRODUCT.id] || 0;
        const changeButton = event.target.closest("[data-change]");

        if (changeButton) {
            setQuantity(PRODUCT.id, current + Number(changeButton.dataset.change));
        } else if (event.target.closest("[data-remove]")) {
            setQuantity(PRODUCT.id, 0);
        }
    });

    drawer.addEventListener("click", function (event) {
        if (event.target.closest("[data-close-basket]")) {
            closeDrawer();
        }
    });

    // Checkout: guests are sent to log in first
    document.getElementById("basket-checkout").addEventListener("click", function () {
        if (!getSession()) {
            window.location.href = "login.html?next=checkout";
            return;
        }

        checkoutMessage.textContent = "Checkout isn't built yet. This prototype stops here.";
        checkoutMessage.hidden = false;
    });

    // "Add to basket" button on the product section
    const addButton = document.querySelector(".Product .basket-button");
    const quantityInput = document.getElementById("quantity");

    if (addButton && quantityInput) {
        addButton.addEventListener("click", function () {
            const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.floor(Number(quantityInput.value)) || 1));

            addItem(PRODUCT.id, quantity);

            addedMessage.textContent = quantity + " × " + PRODUCT.name + " added to your basket.";
            addedMessage.hidden = false;
            checkoutMessage.hidden = true;
            openDrawer();
        });
    }

    // Keep the badge in sync if the basket changes in another tab
    window.addEventListener("storage", function (event) {
        if (event.key && event.key.indexOf("lg-basket") === 0) {
            render();
        }
    });

    mergeGuestBasket();
    render();

    // Open the basket straight away after logging in from Checkout
    if (new URLSearchParams(window.location.search).get("basket") === "open") {
        history.replaceState(null, "", window.location.pathname);
        document.addEventListener("DOMContentLoaded", openDrawer);
    }

    // Expose a re-render so auth.js can refresh after logging out
    window.LGBasket = { render: render };
})();
