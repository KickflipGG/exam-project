import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "./firebase-config.js";

const loadingEl = document.querySelector("#admin-loading");
const adminPanel = document.querySelector("#admin-panel");
const logoutButton = document.querySelector("#logout-button");
const addBookForm = document.querySelector("#add-book-form");
const booksTableBody = document.querySelector("#books-table-body");
const messageEl = document.querySelector("#admin-message");
const statusEl = document.querySelector("#admin-status");
const booksCollection = collection(db, "books");

const inputClass = "w-full h-10 px-3 bg-surface border border-accent rounded-lg text-sm " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary " +
  "user-invalid:border-danger";
const saveButtonClass = "inline-flex h-10 min-w-10 items-center justify-center px-3 text-lg font-bold " +
  "text-surface bg-primary rounded-lg cursor-pointer hover:brightness-90 " +
  "disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 " +
  "focus-visible:outline-offset-2 focus-visible:outline-primary";
const deleteButtonClass = "h-10 px-3 text-sm font-semibold text-danger bg-danger/10 border border-danger " +
  "rounded-lg cursor-pointer hover:brightness-95 disabled:opacity-60 disabled:cursor-not-allowed " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

function showMessage(text) {
  if (!messageEl) return;
  messageEl.textContent = text;
  messageEl.classList.remove("hidden");
}

function hideMessage() {
  if (!messageEl) return;
  messageEl.textContent = "";
  messageEl.classList.add("hidden");
}

function showStatus(text) {
  if (!statusEl) return;
  statusEl.textContent = text;
  statusEl.classList.remove("hidden");
}

function hideStatus() {
  if (!statusEl) return;
  statusEl.textContent = "";
  statusEl.classList.add("hidden");
}

function getAdminErrorMessage(error) {
  switch (error?.code) {
    case "permission-denied":
      return "Недостаточно прав для выполнения операции";
    case "unauthenticated":
      return "Сессия истекла. Войдите снова";
    case "unavailable":
      return "Сервис временно недоступен. Проверьте подключение к интернету";
    default:
      return "Не удалось выполнить операцию. Попробуйте ещё раз";
  }
}

function validateBook(book) {
  if (!book.title || !book.author || !book.genre) {
    return "Заполните все поля книги";
  }
  if (!Number.isInteger(book.year) || book.year < 1 || book.year > 9999) {
    return "Введите корректный год издания";
  }
  return "";
}

function createInput(name, label, value, type = "text") {
  const input = document.createElement("input");
  input.name = name;
  input.type = type;
  input.value = value ?? "";
  input.required = true;
  input.autocomplete = "off";
  input.className = inputClass;
  input.setAttribute("aria-label", label);
  if (type === "number") {
    input.min = "1";
    input.max = "9999";
    input.step = "1";
  }
  return input;
}

function createBookRow(bookId, book) {
  const row = document.createElement("tr");
  row.dataset.id = bookId;
  row.className = "border-t border-accent align-top";

  const fields = [
    { name: "title", label: "Название книги", value: book.title },
    { name: "author", label: "Автор", value: book.author },
    { name: "year", label: "Год издания", value: book.year, type: "number" },
    { name: "genre", label: "Жанр", value: book.genre },
  ];

  for (const field of fields) {
    const cell = document.createElement("td");
    cell.className = "py-3 pr-3";
    cell.append(createInput(field.name, field.label, field.value, field.type));
    row.append(cell);
  }

  const actionsCell = document.createElement("td");
  actionsCell.className = "py-3 pl-3";
  const actions = document.createElement("div");
  actions.className = "flex items-center gap-2";

  const saveButton = document.createElement("button");
  saveButton.type = "button";
  saveButton.dataset.action = "save";
  saveButton.className = saveButtonClass;
  saveButton.textContent = "✓";
  saveButton.title = "Сохранить изменения";
  saveButton.setAttribute("aria-label", "Сохранить изменения");

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.dataset.action = "delete";
  deleteButton.className = deleteButtonClass;
  deleteButton.textContent = "Удалить";
  deleteButton.title = "Удалить книгу";
  deleteButton.setAttribute("aria-label", "Удалить книгу");

  actions.append(saveButton, deleteButton);
  actionsCell.append(actions);
  row.append(actionsCell);

  return row;
}

function setTablePlaceholder(text) {
  booksTableBody.replaceChildren();
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 5;
  cell.className = "py-6 text-center text-text/70";
  cell.textContent = text;
  row.append(cell);
  booksTableBody.append(row);
}

async function loadBooks() {
  try {
    const snapshot = await getDocs(booksCollection);
    booksTableBody.replaceChildren();

    if (snapshot.empty) {
      setTablePlaceholder("Книг пока нет. Добавьте первую книгу.");
      return true;
    }

    for (const bookDoc of snapshot.docs) {
      booksTableBody.append(createBookRow(bookDoc.id, bookDoc.data()));
    }
    return true;
  } catch (error) {
    console.error("Не удалось загрузить книги:", error);
    setTablePlaceholder("Не удалось загрузить список книг. Попробуйте обновить страницу.");
    showMessage(getAdminErrorMessage(error));
    return false;
  }
}

function readBookFromRow(row) {
  const book = {
    title: row.querySelector('input[name="title"]').value.trim(),
    author: row.querySelector('input[name="author"]').value.trim(),
    year: Number(row.querySelector('input[name="year"]').value),
    genre: row.querySelector('input[name="genre"]').value.trim(),
  };

  const invalidInput = [...row.querySelectorAll("input")].find((input) => !input.checkValidity());
  if (invalidInput) {
    invalidInput.reportValidity();
    showMessage("Проверьте заполнение полей книги");
    return null;
  }

  const validationMessage = validateBook(book);
  if (validationMessage) {
    showMessage(validationMessage);
    return null;
  }

  return book;
}

async function saveBookRow(row, button) {
  const book = readBookFromRow(row);
  if (!book) return;

  button.disabled = true;
  try {
    await updateDoc(doc(db, "books", row.dataset.id), book);
    row.querySelector('input[name="title"]').value = book.title;
    row.querySelector('input[name="author"]').value = book.author;
    row.querySelector('input[name="year"]').value = book.year;
    row.querySelector('input[name="genre"]').value = book.genre;
    showStatus("Изменения сохранены");
  } catch (error) {
    console.error("Не удалось сохранить книгу:", error);
    showMessage(getAdminErrorMessage(error));
  } finally {
    button.disabled = false;
  }
}

async function deleteBookRow(row, button) {
  const title = row.querySelector('input[name="title"]').value.trim();
  const question = title ? `Удалить книгу «${title}»?` : "Удалить книгу?";
  if (!window.confirm(question)) return;

  button.disabled = true;
  try {
    await deleteDoc(doc(db, "books", row.dataset.id));
    const loaded = await loadBooks();
    if (loaded) showStatus("Книга удалена");
  } catch (error) {
    console.error("Не удалось удалить книгу:", error);
    showMessage(getAdminErrorMessage(error));
    button.disabled = false;
  }
}

addBookForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage();
  hideStatus();

  const formData = new FormData(addBookForm);
  const book = {
    title: String(formData.get("title") ?? "").trim(),
    author: String(formData.get("author") ?? "").trim(),
    year: Number(formData.get("year")),
    genre: String(formData.get("genre") ?? "").trim(),
  };

  const validationMessage = validateBook(book);
  if (validationMessage) {
    showMessage(validationMessage);
    return;
  }

  const submitBtn = addBookForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    await addDoc(booksCollection, book);
    addBookForm.reset();
    const loaded = await loadBooks();
    if (loaded) showStatus("Книга добавлена");
    addBookForm.querySelector('input[name="title"]')?.focus();
  } catch (error) {
    console.error("Не удалось добавить книгу:", error);
    showMessage(getAdminErrorMessage(error));
  } finally {
    submitBtn.disabled = false;
  }
});

booksTableBody?.addEventListener("click", async (event) => {
  const target = event.target instanceof Element ? event.target : null;
  const button = target?.closest("button[data-action]");
  const row = button?.closest("tr");
  if (!button || !row) return;

  hideMessage();
  hideStatus();

  if (button.dataset.action === "save") {
    await saveBookRow(row, button);
  } else if (button.dataset.action === "delete") {
    await deleteBookRow(row, button);
  }
});

logoutButton?.addEventListener("click", async () => {
  logoutButton.disabled = true;
  hideMessage();
  hideStatus();
  try {
    await signOut(auth);
    window.location.href = "./index.html";
  } catch (error) {
    console.error("Не удалось выйти из аккаунта:", error);
    showMessage(getAdminErrorMessage(error));
    logoutButton.disabled = false;
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "./index.html";
    return;
  }

  try {
    const userSnap = await getDoc(doc(db, "users", user.uid));
    if (!userSnap.exists() || userSnap.data().role !== "admin") {
      await signOut(auth);
      window.location.href = "./index.html";
      return;
    }

    loadingEl?.classList.add("hidden");
    adminPanel?.classList.remove("hidden");
    await loadBooks();
  } catch (error) {
    console.error("Не удалось проверить права администратора:", error);
    if (loadingEl) {
      loadingEl.textContent = "Не удалось проверить права доступа. Обновите страницу.";
    }
  }
});
