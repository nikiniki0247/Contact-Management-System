
/* =========================================
   CONTACTFLOW 2.0
   Contact Management System
========================================= */

// DOM ELEMENTS
const contactForm = document.getElementById("contactForm");
const contactModal = document.getElementById("contactModal");
const contactList = document.getElementById("contactList");
const contactName = document.getElementById("contactName");
const contactPhone = document.getElementById("contactPhone");
const contactEmail = document.getElementById("contactEmail");
const contactCategory = document.getElementById("contactCategory");
const editIndex = document.getElementById("editIndex");
const formTitle = document.getElementById("formTitle");
const searchInput = document.getElementById("searchInput");
const totalContacts = document.getElementById("totalContacts");
const searchStatus = document.getElementById("searchStatus");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");
const sortSelect = document.getElementById("sortSelect");
const favoriteFilter = document.getElementById("favoriteFilter");
const exportBtn = document.getElementById("exportBtn");
const toastContainer = document.getElementById("toastContainer");

// APPLICATION DATA
const STORAGE_KEY = "contactFlow_contacts";
const THEME_KEY = "contactFlow_theme";

let contacts = loadContacts();
let showFavoritesOnly = false;

// SAFE HTML OUTPUT
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// LOAD CONTACTS

function loadContacts() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        if (!Array.isArray(saved)) return [];

        return saved.filter(contact =>
            contact &&
            typeof contact.id === "string" &&
            typeof contact.name === "string" &&
            typeof contact.phone === "string"
        ).map(contact => ({
            id: contact.id,
            name: contact.name,
            phone: contact.phone,
            email: contact.email || "",
            category: contact.category || "Personal",
            favorite: contact.favorite === true
        }));

    } catch (error) {
        console.error("Unable to load contacts:", error);
        return [];
    }
}


// SAVE CONTACTS
function saveContacts() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(contacts)
        );
        return true;
    } catch (error) {
        console.error("Unable to save contacts:", error);
        showToast("Storage error. Changes could not be saved.", "error");
        return false;
    }
}

// NOTIFICATION SYSTEM
function showToast(message, type = "success") {
    const toast = document.createElement("div");

    toast.className = `toast ${type}`;
    toast.textContent = message;

    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add("visible");
    });

    setTimeout(() => {
        toast.classList.remove("visible");
        setTimeout(() => toast.remove(), 300);
    }, 2800);
}

// GENERATE AVATAR INITIALS
function getInitials(name) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join("");
}

// RENDER CONTACTS

function displayContacts() {

    const searchTerm = searchInput.value.trim().toLowerCase();

    // SEARCH BY NAME, PHONE, EMAIL OR CATEGORY
    let filteredContacts = contacts.filter(contact => {

        const searchableText = [
            contact.name,
            contact.phone,
            contact.email,
            contact.category
        ].join(" ").toLowerCase();

        return searchableText.includes(searchTerm);
    });

    // FAVOURITES FILTER
    if (showFavoritesOnly) {
        filteredContacts = filteredContacts.filter(
            contact => contact.favorite
        );
    }

    // SORT CONTACTS
    filteredContacts.sort((a, b) => {
        return sortSelect.value === "name-desc"
            ? b.name.localeCompare(a.name)
            : a.name.localeCompare(b.name);
    });

    // UPDATE STATISTICS
    totalContacts.textContent = contacts.length;

    searchStatus.textContent = searchTerm
        ? `${filteredContacts.length} found`
        : "Ready";

    // EMPTY STATE
    if (filteredContacts.length === 0) {

        const message = contacts.length === 0
            ? "Add your first contact to get started."
            : "Try another search or change your filters.";

        contactList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">♧</div>
                <h3>No contacts found</h3>
                <p>${message}</p>

                ${contacts.length === 0
                    ? `<button class="primary-btn" onclick="openForm()">
                        + Add Contact
                       </button>`
                    : ""}
            </div>
        `;

        return;
    }

    // DISPLAY CONTACTS
    contactList.innerHTML = filteredContacts.map(contact => `

        <div class="contact-row">

            <div class="contact-person">

                <div class="contact-avatar">
                    ${escapeHTML(getInitials(contact.name))}
                </div>

                <div class="contact-info">

                    <h4>${escapeHTML(contact.name)}</h4>

                    <span class="category-badge">
                        ${escapeHTML(contact.category || "Personal")}
                    </span>

                </div>

            </div>

            <div class="contact-details">

                <div class="contact-phone">
                    ${escapeHTML(contact.phone)}
                </div>

                <div class="contact-email">
                    ${contact.email
                        ? escapeHTML(contact.email)
                        : "No email added"}
                </div>

            </div>

            <div class="action-buttons">

                <button
                    class="favorite-btn ${contact.favorite ? "is-favorite" : ""}"
                    data-action="favorite"
                    data-id="${escapeHTML(contact.id)}"
                    title="Toggle favorite"
                >
                    ${contact.favorite ? "★" : "☆"}
                </button>

                <button
                    class="edit-btn"
                    data-action="edit"
                    data-id="${escapeHTML(contact.id)}"
                >
                    Edit
                </button>

                <button
                    class="delete-btn"
                    data-action="delete"
                    data-id="${escapeHTML(contact.id)}"
                >
                    Delete
                </button>

            </div>

        </div>

    `).join("");
}


// ADD CONTACT FORM
function openForm() {
    contactForm.reset();
    editIndex.value = "";
    formTitle.textContent = "Add New Contact";

    contactModal.classList.add("show");
    contactName.focus();
}

// CLOSE FORM
function closeForm() {
    contactModal.classList.remove("show");
    contactForm.reset();
    editIndex.value = "";
}

// SAVE OR UPDATE CONTACT
contactForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = contactName.value.trim();
    const phone = contactPhone.value.trim();
    const email = contactEmail.value.trim();
    const category = contactCategory.value;
    const existingId = editIndex.value;

    if (name.length < 2) {
        showToast("Please enter a valid name.", "error");
        return;
    }

    const digitCount = phone.replace(/\D/g, "").length;

    if (
        !/^\+?[0-9\s()-]+$/.test(phone) ||
        digitCount < 7 ||
        digitCount > 15
    ) {
        showToast("Enter a valid phone number.", "error");
        return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast("Enter a valid email address.", "error");
        return;
    }

    const duplicate = contacts.find(contact =>
        contact.phone.replace(/\D/g, "") === phone.replace(/\D/g, "") &&
        contact.id !== existingId
    );

    if (duplicate) {
        showToast("This phone number already exists!", "error");
        return;
    }

    let updatedContacts = [...contacts];

    if (existingId) {

        const index = updatedContacts.findIndex(
            contact => contact.id === existingId
        );

        if (index === -1) {
            showToast("Contact could not be found.", "error");
            return;
        }

        updatedContacts[index] = {
            ...updatedContacts[index],
            name,
            phone,
            email,
            category
        };

    } else {

        updatedContacts.push({
            id: crypto.randomUUID(),
            name,
            phone,
            email,
            category,
            favorite: false,
            createdAt: new Date().toISOString()
        });
    }

    const previousContacts = contacts;
    contacts = updatedContacts;

    if (!saveContacts()) {
        contacts = previousContacts;
        return;
    }

    const wasEditing = Boolean(existingId);

    closeForm();
    displayContacts();

    showToast(
        wasEditing
            ? "Contact updated successfully!"
            : "Contact added successfully!"
    );
});


// SEARCH CONTACTS
function searchContacts() {
    displayContacts();
}

// CONTACT ACTIONS
contactList.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    const contact = contacts.find(item => item.id === id);

    if (!contact) return;

    if (action === "edit") {

    editIndex.value = contact.id;

    contactName.value = contact.name;
    contactPhone.value = contact.phone;
    contactEmail.value = contact.email || "";
    contactCategory.value = contact.category || "Personal";

    formTitle.textContent = "Update Contact";
    contactModal.classList.add("show");

    contactName.focus();
}
    if (action === "delete") {

        if (!confirm(`Delete ${contact.name} from your contacts?`)) {
            return;
        }

        const previousContacts = contacts;
        contacts = contacts.filter(item => item.id !== id);

        if (!saveContacts()) {
            contacts = previousContacts;
            return;
        }

        displayContacts();
        showToast("Contact deleted successfully!");
    }

    
if (action === "favorite") {

    const previousContacts = contacts;
    const wasFavorite = contact.favorite;

    contacts = contacts.map(item =>
        item.id === id
            ? { ...item, favorite: !item.favorite }
            : item
    );

    if (!saveContacts()) {
        contacts = previousContacts;
        return;
    }

    displayContacts();

    showToast(
        wasFavorite
            ? "Removed from favorites!"
            : "Added to favorites!"
    );
}

});

// FAVORITES FILTER
favoriteFilter.addEventListener("click", function() {

    showFavoritesOnly = !showFavoritesOnly;

    favoriteFilter.classList.toggle(
        "filter-active",
        showFavoritesOnly
    );

    favoriteFilter.textContent = showFavoritesOnly
        ? "★ Favorites"
        : "☆ Favorites";

    displayContacts();
});

// SORT CONTACTS
sortSelect.addEventListener("change", displayContacts);

// DARK / LIGHT THEME
function applyTheme(theme) {

    const isDark = theme === "dark";

    document.body.classList.toggle("dark-mode", isDark);

    themeIcon.textContent = isDark ? "☀" : "☾";
    themeLabel.textContent = isDark ? "Light Mode" : "Dark Mode";

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    themeToggle.setAttribute("aria-pressed", String(isDark));
}

function saveTheme(theme) {
    try {
        localStorage.setItem(THEME_KEY, theme);
        return true;
    } catch (error) {
        showToast("Theme preference could not be saved.", "error");
        return false;
    }
}

let currentTheme = "light";

try {
    const savedTheme = localStorage.getItem(THEME_KEY);

    if (savedTheme === "dark" || savedTheme === "light") {
        currentTheme = savedTheme;
    }
} catch (error) {
    console.warn("Theme preference unavailable.");
}

applyTheme(currentTheme);

themeToggle.addEventListener("click", function() {

    const newTheme = currentTheme === "dark"
        ? "light"
        : "dark";

    if (!saveTheme(newTheme)) return;

    currentTheme = newTheme;
    applyTheme(currentTheme);

    showToast(
        `${newTheme === "dark" ? "Dark" : "Light"} mode enabled.`
    );
});

// EXPORT CONTACTS TO CSV
exportBtn.addEventListener("click", function() {

    if (contacts.length === 0) {
        showToast("No contacts available to export.", "error");
        return;
    }

    function csvEscape(value) {
        return `"${String(value).replace(/"/g, '""')}"`;
    }

    const rows = [
        ["Name", "Phone Number", "Favorite"],
        ...contacts.map(contact => [
            contact.name,
            contact.phone,
            contact.favorite ? "Yes" : "No"
        ])
    ];

    const csvContent = "\uFEFF" +
        rows.map(row => row.map(csvEscape).join(",")).join("\r\n");

    const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ContactFlow_Contacts.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("Contacts exported successfully!");
});

// CLOSE MODAL ON BACKDROP CLICK
contactModal.addEventListener("click", function(event) {

    if (event.target === contactModal) {
        closeForm();
    }
});

// CLOSE MODAL WITH ESCAPE
document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        closeForm();
    }
});

// INITIALIZE APPLICATION
displayContacts();

console.log("ContactFlow initialized successfully.");
