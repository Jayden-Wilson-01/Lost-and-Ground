const API_BASE = "http://localhost:3000/api";

const SESSION_KEY = "lg-session";

// The logged-in session saved by auth.js (null when logged out)
function getSession() {
    try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY)) ||
            JSON.parse(localStorage.getItem(SESSION_KEY));
    } catch (error) {
        return null;
    }
}

async function api(path, { method = "GET", body } = {}) {
    let response;
    const headers = body ? { "Content-Type": "application/json" } : {};
    const session = getSession();

    // The back end works out who you are from this token
    if (session && session.token) {
        headers.Authorization = "Bearer " + session.token;
    }

    try {
        response = await fetch(API_BASE + path, {
            method,
            headers: headers,
            body: body ? JSON.stringify(body) : undefined
        });
    } catch (error) {
        throw new Error("Can't reach the shop server. Is the back end running?");
    }

    // error handling

    const data = await response.json().catch(function () { return {}; });

    if (!response.ok) {
        // Token missing, expired or rejected: forget it so the user is asked to log in again
        if (response.status === 401 && session) {
            sessionStorage.removeItem(SESSION_KEY);
            localStorage.removeItem(SESSION_KEY);
        }

        throw new Error(data.error || "Something went wrong");
    }

    return data;
}

