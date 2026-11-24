/*
   Lost & Ground: login, sign up and forgotten password

   PROTOTYPE ONLY */

(function () {
    "use strict";

    const USERS_KEY = "lg-users";
    const SESSION_KEY = "lg-session";
    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    /* ---------- Small helpers ---------- */

    function readJSON(storage, key, fallback) {
        try {
            const value = JSON.parse(storage.getItem(key));
            return value === null ? fallback : value;
        } catch (error) {
            return fallback;
        }
    }

    function writeJSON(storage, key, value) {
        try {
            storage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            return false;
        }
    }

    function wait(ms) {
        return new Promise(function (resolve) {
            setTimeout(resolve, ms);
        });
    }

    function normaliseEmail(email) {
        return email.trim().toLowerCase();
    }

    function randomSalt() {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        return Array.from(bytes, function (b) {
            return b.toString(16).padStart(2, "0");
        }).join("");
    }

    async function hashPassword(password, salt) {
        const data = new TextEncoder().encode(salt + password);

        if (window.crypto && crypto.subtle) {
            const buffer = await crypto.subtle.digest("SHA-256", data);
            return Array.from(new Uint8Array(buffer), function (b) {
                return b.toString(16).padStart(2, "0");
            }).join("");
        }

        // Fallback for browsers that block crypto.subtle on local files
        let hash = 5381;
        data.forEach(function (byte) {
            hash = ((hash << 5) + hash + byte) >>> 0;
        });
        return "fallback-" + hash.toString(16);
    }

    /* ---------- Account storage (swap for API calls later) ---------- */

    function getUsers() {
        return readJSON(localStorage, USERS_KEY, {});
    }

    async function createAccount(details) {
        await wait(700); // pretend network delay

        const users = getUsers();
        const email = normaliseEmail(details.email);

        if (users[email]) {
            throw new Error("An account with that email already exists. Try logging in instead.");
        }

        const salt = randomSalt();

        users[email] = {
            firstName: details.firstName.trim(),
            lastName: details.lastName.trim(),
            newsletter: details.newsletter,
            salt: salt,
            passwordHash: await hashPassword(details.password, salt),
            createdAt: new Date().toISOString()
        };

        if (!writeJSON(localStorage, USERS_KEY, users)) {
            throw new Error("Your browser blocked saving the account. Try a different browser.");
        }
    }

    async function logIn(email, password, remember) {
        await wait(700);

        const user = getUsers()[normaliseEmail(email)];
        const hash = user ? await hashPassword(password, user.salt) : null;

        // Same message for "no account" and "wrong password" so the form
        // doesn't reveal which emails have accounts.
        if (!user || hash !== user.passwordHash) {
            throw new Error("That email and password don't match. Please try again.");
        }

        const session = {
            email: normaliseEmail(email),
            firstName: user.firstName
        };

        // "Remember me" keeps you logged in after closing the browser
        clearSession();
        writeJSON(remember ? localStorage : sessionStorage, SESSION_KEY, session);

        return session;
    }

    async function requestPasswordReset(email) {
        await wait(900);
        // A real backend would email a one-time reset link here.
        return normaliseEmail(email);
    }

    function getSession() {
        return readJSON(sessionStorage, SESSION_KEY, null) ||
            readJSON(localStorage, SESSION_KEY, null);
    }

    function clearSession() {
        try {
            sessionStorage.removeItem(SESSION_KEY);
            localStorage.removeItem(SESSION_KEY);
        } catch (error) {
            // storage unavailable
        }
    }

    /* ---------- Form helpers ---------- */

    function setError(input, message) {
        const feedback = document.getElementById(input.id + "-error");

        input.classList.toggle("is-invalid", Boolean(message));
        input.setAttribute("aria-invalid", message ? "true" : "false");

        if (feedback) {
            feedback.textContent = message || "";
        }

        return !message;
    }

    function showAlert(element, type, message) {
        element.className = "auth-alert " + type;
        element.textContent = message;
        element.hidden = false;
        element.focus();
    }

    function setLoading(button, loading, text) {
        if (loading) {
            button.dataset.text = button.textContent;
            button.textContent = text;
            button.disabled = true;
        } else {
            button.textContent = button.dataset.text;
            button.disabled = false;
        }
    }

    function checkEmail(input) {
        const value = input.value.trim();

        if (!value) {
            return setError(input, "Please enter your email address.");
        }

        if (!EMAIL_PATTERN.test(value)) {
            return setError(input, "Please enter a valid email, like name@example.com.");
        }

        return setError(input, "");
    }

    function checkRequired(input, message) {
        return setError(input, input.value.trim() ? "" : message);
    }

    function focusFirstError(form) {
        const firstError = form.querySelector(".is-invalid");

        if (firstError) {
            firstError.focus();
        }
    }

    // Re-check a field as the user fixes it, once it has shown an error
    function liveCheck(input, check) {
        input.addEventListener("input", function () {
            if (input.classList.contains("is-invalid")) {
                check();
            }
        });

        input.addEventListener("blur", function () {
            if (input.value) {
                check();
            }
        });
    }

    /* ---------- Show / hide password buttons ---------- */

    document.querySelectorAll(".toggle-password").forEach(function (button) {
        button.addEventListener("click", function () {
            const input = document.getElementById(button.getAttribute("aria-controls"));
            const icon = button.querySelector(".fa");
            const showing = input.type === "text";

            input.type = showing ? "password" : "text";
            icon.className = showing ? "fa fa-eye" : "fa fa-eye-slash";
            button.setAttribute("aria-pressed", String(!showing));
            button.setAttribute("aria-label", showing ? "Show password" : "Hide password");
        });
    });

    /* ---------- Account icon in the navbar (every page) ---------- */

    const session = getSession();
    const accountLink = document.querySelector('.otherlinks a[href="login.html"]');

    if (accountLink && session) {
        accountLink.classList.add("logged-in");
        accountLink.setAttribute("aria-label", "Your account (logged in as " + session.firstName + ")");
        accountLink.title = "Logged in as " + session.firstName;
    }

    /* ---------- Login page ---------- */

    const loginForm = document.getElementById("login-form");

    if (loginForm) {
        const email = document.getElementById("login-email");
        const password = document.getElementById("login-password");
        const remember = document.getElementById("remember-me");
        const alert = document.getElementById("login-alert");
        const button = loginForm.querySelector('button[type="submit"]');
        const loggedInPanel = document.getElementById("logged-in");
        const loginContent = document.getElementById("login-content");

        function showLoggedIn(current) {
            document.getElementById("logged-in-name").textContent = current.firstName;
            document.getElementById("logged-in-email").textContent = current.email;
            loginContent.hidden = true;
            loggedInPanel.hidden = false;
        }

        if (session) {
            showLoggedIn(session);
        }

        const params = new URLSearchParams(window.location.search);
        const goingToCheckout = params.get("next") === "checkout";

        if (goingToCheckout && !session) {
            alert.className = "auth-alert success";
            alert.textContent = "Log in to check out. Your basket will be saved to your account.";
            alert.hidden = false;
        }

        // Message passed from the sign up page
        if (params.get("registered") === "1") {
            alert.className = "auth-alert success";
            alert.textContent = "Account created! Log in with your new details.";
            alert.hidden = false;
        }

        liveCheck(email, function () { checkEmail(email); });
        liveCheck(password, function () { checkRequired(password, "Please enter your password."); });

        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            alert.hidden = true;

            const valid = [
                checkEmail(email),
                checkRequired(password, "Please enter your password.")
            ].every(Boolean);

            if (!valid) {
                focusFirstError(loginForm);
                return;
            }

            setLoading(button, true, "Logging in…");

            try {
                const current = await logIn(email.value, password.value, remember.checked);
                showAlert(alert, "success", "Welcome back, " + current.firstName + "! Taking you to the shop…");
                setTimeout(function () {
                    // Came from the basket's Checkout button? Go back to the basket.
                    window.location.href = goingToCheckout ? "index.html?basket=open" : "index.html#product";
                }, 1200);
            } catch (error) {
                setLoading(button, false);
                password.value = "";
                showAlert(alert, "error", error.message);
            }
        });

        document.getElementById("log-out").addEventListener("click", function () {
            clearSession();

            if (window.LGBasket) {
                window.LGBasket.render();
            }

            loggedInPanel.hidden = true;
            loginContent.hidden = false;
            loginForm.reset();
            email.focus();
        });
    }

    /* ---------- Sign up page ---------- */

    const signupForm = document.getElementById("signup-form");

    if (signupForm) {
        const firstName = document.getElementById("first-name");
        const lastName = document.getElementById("last-name");
        const email = document.getElementById("signup-email");
        const password = document.getElementById("signup-password");
        const confirm = document.getElementById("confirm-password");
        const terms = document.getElementById("terms");
        const newsletter = document.getElementById("newsletter");
        const alert = document.getElementById("signup-alert");
        const button = signupForm.querySelector('button[type="submit"]');
        const bar = document.querySelector(".strength span");
        const hint = document.getElementById("password-hint");

        const levels = [
            { text: "Use at least 8 characters, including a letter and a number.", colour: "transparent", width: "0%" },
            { text: "Strength: weak", colour: "#B3261E", width: "25%" },
            { text: "Strength: okay", colour: "#D27A2C", width: "50%" },
            { text: "Strength: good", colour: "#8A8F2B", width: "75%" },
            { text: "Strength: strong", colour: "#4F8A3C", width: "100%" }
        ];

        function strengthOf(value) {
            if (!value) {
                return 0;
            }

            let score = 0;
            if (value.length >= 8) score++;
            if (/[a-z]/i.test(value) && /\d/.test(value)) score++;
            if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
            if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score++;

            return Math.max(1, score);
        }

        function updateStrength() {
            const level = levels[strengthOf(password.value)];
            bar.style.width = level.width;
            bar.style.backgroundColor = level.colour;
            hint.textContent = level.text;
        }

        function checkPassword() {
            const value = password.value;

            if (!value) {
                return setError(password, "Please create a password.");
            }

            if (value.length < 8 || !/[a-z]/i.test(value) || !/\d/.test(value)) {
                return setError(password, "Your password needs at least 8 characters, including a letter and a number.");
            }

            return setError(password, "");
        }

        function checkConfirm() {
            if (!confirm.value) {
                return setError(confirm, "Please type your password again.");
            }

            return setError(confirm, confirm.value === password.value ? "" : "Passwords don't match.");
        }

        function checkTerms() {
            return setError(terms, terms.checked ? "" : "You need to agree to the terms to create an account.");
        }

        password.addEventListener("input", function () {
            updateStrength();
            if (confirm.value) {
                checkConfirm();
            }
        });

        liveCheck(firstName, function () { checkRequired(firstName, "Please enter your first name."); });
        liveCheck(lastName, function () { checkRequired(lastName, "Please enter your last name."); });
        liveCheck(email, function () { checkEmail(email); });
        liveCheck(password, checkPassword);
        liveCheck(confirm, checkConfirm);
        terms.addEventListener("change", checkTerms);

        signupForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            alert.hidden = true;

            const valid = [
                checkRequired(firstName, "Please enter your first name."),
                checkRequired(lastName, "Please enter your last name."),
                checkEmail(email),
                checkPassword(),
                checkConfirm(),
                checkTerms()
            ].every(Boolean);

            if (!valid) {
                focusFirstError(signupForm);
                return;
            }

            setLoading(button, true, "Creating account…");

            try {
                await createAccount({
                    firstName: firstName.value,
                    lastName: lastName.value,
                    email: email.value,
                    password: password.value,
                    newsletter: newsletter.checked
                });
                showAlert(alert, "success", "Welcome to Lost & Ground, " + firstName.value.trim() + "! Taking you to log in…");
                setTimeout(function () {
                    window.location.href = "login.html?registered=1";
                }, 1400);
            } catch (error) {
                setLoading(button, false);
                showAlert(alert, "error", error.message);
            }
        });

        updateStrength();
    }

    /* ---------- Forgotten password page ---------- */

    const forgotForm = document.getElementById("forgot-form");

    if (forgotForm) {
        const email = document.getElementById("reset-email");
        const button = forgotForm.querySelector('button[type="submit"]');
        const formContent = document.getElementById("forgot-content");
        const done = document.getElementById("reset-sent");

        liveCheck(email, function () { checkEmail(email); });

        forgotForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            if (!checkEmail(email)) {
                email.focus();
                return;
            }

            setLoading(button, true, "Sending link…");
            const sentTo = await requestPasswordReset(email.value);
            setLoading(button, false);

            // Same message whether or not the account exists
            document.getElementById("reset-email-shown").textContent = sentTo;
            formContent.hidden = true;
            done.hidden = false;
            done.focus();
        });

        document.getElementById("reset-again").addEventListener("click", function () {
            forgotForm.reset();
            setError(email, "");
            done.hidden = true;
            formContent.hidden = false;
            email.focus();
        });
    }
})();
