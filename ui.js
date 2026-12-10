// ui.js: the page wiring and saving. The shop rules live in logic.js.
// Loading the page only READS saved data. Nothing is written to localStorage
// until the user does a real action and that action succeeds.

var STORAGE_KEY = "mini-khata";

// R7: read saved data. Missing, broken or blocked storage must never crash the page.
function loadSavedData() {
  var text;
  try {
    text = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    return null;
  }
  if (text === null) return null;

  try {
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

// R7: write the current data. Returns false if the browser refused.
// Only finishAction calls this, and only after a successful action, so a page
// load, invalid saved data or a refused action never overwrites the old value.
function saveAfterAction() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(khata.getData()));
    return true;
  } catch (error) {
    return false;
  }
}

// The rules object. createKhata itself decides what saved data is safe to keep.
var khata = createKhata(loadSavedData());

// R6: one message area. Every action replaces the previous message.
function showMessage(text, isError) {
  var box = document.getElementById("message");
  box.textContent = text;
  box.className = "";

  if (text === "") return;
  box.className = isError ? "error" : "ok";
}

// Draw the list and the customer dropdowns from the current data.
function render() {
  var customers = khata.getData().customers;
  renderCustomerList(customers);
  fillDropdown("udhaar-customer", customers);
  fillDropdown("payment-customer", customers);
}

function renderCustomerList(customers) {
  var list = document.getElementById("customer-list");
  list.textContent = "";

  if (customers.length === 0) {
    var empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No customers yet. Add your first customer above.";
    list.appendChild(empty);
    return;
  }

  var table = document.createElement("table");
  var head = document.createElement("tr");
  addCell(head, "th", "Name");
  addCell(head, "th", "Phone");
  addCell(head, "th", "Limit (Rs)");
  addCell(head, "th", "Balance (Rs)");
  table.appendChild(head);

  for (var i = 0; i < customers.length; i++) {
    var customer = customers[i];
    var row = document.createElement("tr");
    addCell(row, "td", customer.name);
    addCell(row, "td", customer.phone);
    addCell(row, "td", customer.limit);
    addCell(row, "td", khata.getBalance(customer.phone));
    table.appendChild(row);
  }

  list.appendChild(table);
}

function addCell(row, tagName, value) {
  var cell = document.createElement(tagName);
  cell.textContent = String(value);
  row.appendChild(cell);
}

// The udhaar and payment forms pick a customer from a dropdown (see plan.md).
function fillDropdown(id, customers) {
  var select = document.getElementById(id);
  var chosen = select.value;
  select.textContent = "";

  if (customers.length === 0) {
    var none = document.createElement("option");
    none.value = "";
    none.textContent = "No customers yet";
    select.appendChild(none);
    select.disabled = true;
    return;
  }

  select.disabled = false;
  for (var i = 0; i < customers.length; i++) {
    var option = document.createElement("option");
    option.value = customers[i].phone;
    option.textContent = customers[i].name + " (" + customers[i].phone + ")";
    select.appendChild(option);
  }

  if (chosen !== "") select.value = chosen;
  if (select.value === "") select.value = customers[0].phone;
}

function readInput(id) {
  return document.getElementById(id).value;
}

function setInput(id, value) {
  document.getElementById(id).value = value;
}

// plan.md: the page turns typed text into a number; logic.js still checks it.
// Empty or unusable text becomes NaN, which logic.js refuses.
function readNumber(id) {
  var text = readInput(id).trim();
  if (text === "") return NaN;
  return Number(text);
}

// plan.md: send today's date as "YYYY-MM-DD".
function todayText() {
  var now = new Date();
  var month = String(now.getMonth() + 1).padStart(2, "0");
  var day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// R6 + R7: redraw, save, then say what happened. A refusal changes nothing,
// so there is nothing to save and the old saved data stays as it was.
function finishAction(result, successText) {
  render();

  if (!result.ok) {
    showMessage(result.error, true);
    return;
  }
  if (!saveAfterAction()) {
    showMessage("Change made, but this browser blocked saving. It will be lost on refresh.", true);
    return;
  }
  showMessage(successText, false);
}

function handleAddCustomer(event) {
  event.preventDefault();

  var result = khata.addCustomer({
    name: readInput("customer-name"),
    phone: readInput("customer-phone"),
    limit: readNumber("customer-limit")
  });

  finishAction(result, "Customer added.");

  if (result.ok) {
    setInput("customer-name", "");
    setInput("customer-phone", "");
    setInput("customer-limit", "");
  }
}

function handleAddUdhaar(event) {
  event.preventDefault();

  var amount = readNumber("udhaar-amount");
  var phone = readInput("udhaar-customer");
  var result = khata.addUdhaar(phone, amount, todayText());

  finishAction(result, "Udhaar of Rs " + amount + " added.");

  if (result.ok) setInput("udhaar-amount", "");
}

function handleAddPayment(event) {
  event.preventDefault();

  var amount = readNumber("payment-amount");
  var phone = readInput("payment-customer");
  var result = khata.addPayment(phone, amount, todayText());

  finishAction(result, "Payment of Rs " + amount + " received.");

  if (result.ok) setInput("payment-amount", "");
}

document.getElementById("customer-form").addEventListener("submit", handleAddCustomer);
document.getElementById("udhaar-form").addEventListener("submit", handleAddUdhaar);
document.getElementById("payment-form").addEventListener("submit", handleAddPayment);

// First painting of the page. This only reads data; it never writes it.
render();
