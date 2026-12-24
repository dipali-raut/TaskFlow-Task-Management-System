
const originalFetch = window.fetch.bind(window);

window.fetch = function (resource, options = {}) {
    const url = typeof resource === "string"
        ? resource
        : resource.url;

    if (url.includes("/api/")) {
        const token = sessionStorage.getItem("authToken");

        if (token) {
            const headers = new Headers(options.headers || {});
            headers.set("Authorization", "Bearer " + token);

            options = {
                ...options,
                headers: headers
            };
        }
    }

    return originalFetch(resource, options);
};

console.log("TaskFlow authentication headers enabled.");
