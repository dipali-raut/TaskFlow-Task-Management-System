
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

// Switch to registration
document.getElementById("showRegister").addEventListener("click", function(event) {
    event.preventDefault();

    loginForm.style.display = "none";
    registerForm.style.display = "block";
});

// Switch to login
document.getElementById("showLogin").addEventListener("click", function(event) {
    event.preventDefault();

    registerForm.style.display = "none";
    loginForm.style.display = "block";
});

// User registration
registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("regName").value;
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const role = document.getElementById("regRole").value;

    const message = document.getElementById("registerMessage");

    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password,
                role
            })
        });

        const data = await response.json();

        message.textContent = data.message;

        if (response.ok) {
            registerForm.reset();
            registerForm.style.display = "none";
            loginForm.style.display = "block";
        }

    } catch (error) {
        message.textContent = "Unable to connect to server.";
        console.error(error);
    }
});

// User login
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message;
            return;
        }

        // Save login information
        sessionStorage.setItem("authToken", data.token);
        sessionStorage.setItem("userId", data.user.id);
        sessionStorage.setItem("userName", data.user.name);
        sessionStorage.setItem("userEmail", data.user.email);
        sessionStorage.setItem("userRole", data.user.role);
        window.location.href = "dashboard.html";

    } catch (error) {
        message.textContent = "Unable to connect to server.";
        console.error(error);
    }
});
