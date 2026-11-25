const API_BASE = "http://localhost:3000/api";

async function api(path, { method = "GET", body } = {}) {
    let response;

    try {
        response = await fetch(API_BASE + path, {
            method,
            headers: body ? { "Content-Type": "application/json" } : {},
            body: body ? JSON.stringify(body) : undefined
        });
    } catch (error) {
        throw new Error("Can't reach the shop server. Is the back end running?");
    }

    // error handling

    const data = await response.json().catch(function () { return {}; });

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
    }

    return data;
}

