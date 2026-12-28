
const input = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("chatMessages");
const language = document.getElementById("language");

let history = JSON.parse(
    localStorage.getItem("explorex_history") || "[]"
);

// Safely create a message without inserting HTML from users.
function addMessage(text, type) {
    const message = document.createElement("div");

    message.className = `message ${type}`;
    message.textContent = text;

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;

    return message;
}

// Restore saved messages when the page opens.
function restoreHistory() {
    history.forEach(item => {
        addMessage(
            item.content,
            item.role === "user" ? "user-message" : "bot-message"
        );
    });
}

restoreHistory();

async function sendMessage(customMessage = null) {

    const text = (customMessage || input.value).trim();

    if (!text) return;

    addMessage(text, "user-message");

    input.value = "";

    const previousHistory = [...history];

    history.push({
        role: "user",
        content: text
    });

    const loading = addMessage(
        "ExploreX AI is thinking...",
        "bot-message"
    );

    sendButton.disabled = true;

    try {

        const response = await fetch("/api/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: text,
                history: previousHistory,
                language: language.value
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Something went wrong.");
        }

        loading.remove();

        addMessage(data.reply, "bot-message");

        history.push({
            role: "assistant",
            content: data.reply
        });

        // Keep only the latest 30 messages in this browser.
        history = history.slice(-30);

        localStorage.setItem(
            "explorex_history",
            JSON.stringify(history)
        );

    } catch (error) {

        loading.remove();

        addMessage(
            "Sorry! " + error.message,
            "bot-message"
        );

    } finally {

        sendButton.disabled = false;
        input.focus();

    }
}

sendButton.addEventListener("click", () => sendMessage());

input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        sendMessage();
    }
});

// Suggested travel questions.
document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", () => {
        sendMessage(button.textContent.trim());
    });

});

// Clear saved conversation.
document.getElementById("clearButton").addEventListener("click", () => {

    history = [];

    localStorage.removeItem("explorex_history");

    messages.innerHTML = "";

    addMessage(
        "Hello! Welcome to ExploreX AI. Where would you like your next adventure to begin?",
        "bot-message"
    );

});

// Light and dark mode.
document.getElementById("themeButton").addEventListener("click", () => {

    document.body.classList.toggle("dark");

});

// Voice input.
const voiceButton = document.getElementById("voiceButton");

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (SpeechRecognition) {

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";

    voiceButton.addEventListener("click", () => {
        recognition.start();
    });

    recognition.onresult = event => {
        input.value = event.results[0][0].transcript;
        sendMessage();
    };

    recognition.onerror = () => {
        addMessage(
            "Voice recognition failed. Please type your question.",
            "bot-message"
        );
    };

} else {

    voiceButton.disabled = true;
    voiceButton.title = "Voice recognition is not supported in this browser";

}
