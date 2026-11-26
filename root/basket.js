/* ==========================================================================
   Basket drawer. The basket is stored in the database through the back end
   API (see api.js). You need to be logged in: api.js sends your login token
   and the back end uses it to find your basket.
   ========================================================================== */

(function () {
    "use strict";

    const PRODUCT_ID = 1;                        // product_id in the products table
    const PRODUCT_SIZE = "120 ml";               // not stored in the database
    const PRODUCT_IMAGE = "imgs/product.png";    // the database only has a placeholder URL
    const MAX_QUANTITY = 99;

    let basket = { items: [], subtotal: "0.00" }; // latest basket from the API

    /* ---------- Helpers ---------- */

    // Display only. The back end calculates the real totals.
    function formatPrice(amount) {
        return Number(amount).toLocaleString("en-GB", { style: "currency", currency: "GBP" });
    }

    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }

    function countItems() {
        return basket.items.reduce(function (total, item) {
            return total + item.quantity;
        }, 0);
    }

    function findItem() {
        return basket.items.find(function (item) {
            return item.product_id === PRODUCT_ID;
        });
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
                <p class="basket-message" id="basket-error" role="alert" hidden></p>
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
    const errorMessage = document.getElementById("basket-error");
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

    function clearMessages() {
        addedMessage.hidden = true;
        errorMessage.hidden = true;
        checkoutMessage.hidden = true;
    }

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.hidden = false;
    }

    /* ---------- Back end calls ---------- */

    async function refresh() {
        // Logged out: nothing to fetch, show an empty basket
        if (!getSession()) {
            basket = { items: [], subtotal: "0.00" };
            render();
            return;
        }

        try {
            basket = await api("/basket");
            render();
        } catch (error) {
            showError(error.message);
        }
    }

    async function addItem(quantity) {
        basket = await api("/basket/items", {
            method: "POST",
            body: { product_id: PRODUCT_ID, quantity: quantity }
        });
        render();
    }

    async function setQuantity(itemId, quantity) {
        basket = await api("/basket/items/" + itemId, {
            method: "PATCH",
            body: { quantity: quantity }
        });
        render();
    }

    async function removeItem(itemId) {
        basket = await api("/basket/items/" + itemId, { method: "DELETE" });
        render();
    }

    // Runs an action and shows any error (for example "Only 3 in stock") in the drawer
    async function run(action) {
        clearMessages();

        try {
            await action();
        } catch (error) {
            showError(error.message);
        }
    }

    /* ---------- Render ---------- */

    function render() {
        const count = countItems();
        const item = findItem();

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

        // Item
        if (item) {
            itemsList.innerHTML = `
                <div class="basket-item">
                    <img src="${PRODUCT_IMAGE}" alt="">
                    <div class="basket-item-info">
                        <h3>${escapeHtml(item.name)}</h3>
                        <p>${PRODUCT_SIZE} · ${formatPrice(item.price)} each</p>
                        <div class="basket-item-actions">
                            <div class="basket-qty">
                                <button type="button" data-change="-1" aria-label="Decrease quantity"${item.quantity <= 1 ? " disabled" : ""}>−</button>
                                <span aria-live="polite" aria-label="Quantity ${item.quantity}">${item.quantity}</span>
                                <button type="button" data-change="1" aria-label="Increase quantity"${item.quantity >= MAX_QUANTITY ? " disabled" : ""}>+</button>
                            </div>
                            <button type="button" class="basket-remove" data-remove>Remove</button>
                        </div>
                    </div>
                    <strong class="basket-line-total">${formatPrice(item.line_total)}</strong>
                </div>`;
        } else {
            itemsList.innerHTML = "";
        }

        emptyState.hidden = count > 0;
        footer.hidden = count === 0;
        subtotal.textContent = formatPrice(basket.subtotal);
    }

    /* ---------- Events ---------- */

    // Bag icon opens the drawer (and re-syncs with the database)
    bagLinks.forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            clearMessages();
            refresh();
            openDrawer();
        });
    });

    // + / − / remove inside the drawer
    itemsList.addEventListener("click", function (event) {
        const item = findItem();

        if (!item) {
            return;
        }

        const changeButton = event.target.closest("[data-change]");

        if (changeButton) {
            const newQuantity = item.quantity + Number(changeButton.dataset.change);

            if (newQuantity >= 1) {
                run(function () { return setQuantity(item.basket_item_id, newQuantity); });
            }
        } else if (event.target.closest("[data-remove]")) {
            run(function () { return removeItem(item.basket_item_id); });
        }
    });

    drawer.addEventListener("click", function (event) {
        if (event.target.closest("[data-close-basket]")) {
            closeDrawer();
        }
    });

    // Checkout isn't built yet 
    document.getElementById("basket-checkout").addEventListener("click", function () {
        clearMessages();
        checkoutMessage.textContent = "Checkout isn't built yet. This prototype stops here.";
        checkoutMessage.hidden = false;
    });

    // "Add to basket" button on the product section
    const addButton = document.querySelector(".Product .basket-button");
    const quantityInput = document.getElementById("quantity");

    if (addButton && quantityInput) {
        addButton.addEventListener("click", async function () {
            const quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.floor(Number(quantityInput.value)) || 1));

            // Baskets belong to accounts, so guests log in first and come back to an open basket
            if (!getSession()) {
                window.location.href = "login.html?next=checkout";
                return;
            }

            addButton.disabled = true;
            clearMessages();

            try {
                await addItem(quantity);
                const item = findItem();
                addedMessage.textContent = quantity + " × " + (item ? item.name : "item") + " added to your basket.";
                addedMessage.hidden = false;
            } catch (error) {
                showError(error.message);
                refresh(); // picks up a logged-out state if the token was rejected
            }

            addButton.disabled = false;
            openDrawer();
        });
    }

    // Expose a refresh so auth.js can still call LGBasket.render()
    window.LGBasket = { render: refresh };

    render();
    refresh();
})();