// logic.js: the rules only. No page code, no localStorage, no alerts.
// API (the tests use these names): createKhata(savedData)

function createKhata(savedData) {
  // Restore only the saved data we can trust; anything broken is dropped.
  var customers = loadCustomers(savedData);

  function findCustomer(phone) {
    var wanted = trimText(phone);
    if (wanted === "") return null;
    for (var i = 0; i < customers.length; i++) {
      if (customers[i].phone === wanted) return customers[i];
    }
    return null;
  }

  // R3: balance = all udhaar minus all payments, for one customer only.
  function balanceOf(customer) {
    var balance = 0;
    for (var i = 0; i < customer.transactions.length; i++) {
      var transaction = customer.transactions[i];
      if (transaction.type === "udhaar") balance = balance + transaction.amount;
      if (transaction.type === "payment") balance = balance - transaction.amount;
    }
    return balance;
  }

  // R1: name, phone and a whole-rupee limit above 0, and the phone must be new.
  // R6: every refusal returns a clear message and changes nothing.
  function addCustomer(customer) {
    if (customer === null || typeof customer !== "object") {
      return { ok: false, error: "Customer details are missing" };
    }

    var name = trimText(customer.name);
    var phone = trimText(customer.phone);
    var limit = customer.limit;

    if (name === "") {
      return { ok: false, error: "Name is required" };
    }
    if (phone === "") {
      return { ok: false, error: "Phone is required" };
    }
    // R9: a name may only use English letters a-z, A-Z and spaces.
    if (!/^[A-Za-z ]+$/.test(name)) {
      return { ok: false, error: "Name can only have English letters and spaces" };
    }
    // R9: a phone may only use digits 0-9 and "-", and needs at least one digit.
    if (!/^[0-9-]+$/.test(phone) || !/[0-9]/.test(phone)) {
      return { ok: false, error: "Phone can only have digits (0-9) and \"-\", with at least one digit" };
    }
    if (!isWholeRupees(limit)) {
      return { ok: false, error: "Limit must be a whole number of rupees above 0" };
    }
    if (findCustomer(phone) !== null) {
      return { ok: false, error: "A customer with this phone already exists" };
    }

    customers.push({
      name: name,
      phone: phone,
      limit: limit,
      transactions: []
    });
    return { ok: true };
  }

  // R2: amount must be a whole number of rupees above 0.
  // R4: new udhaar may reach the limit exactly, but never go above it.
  // R6: every refusal returns a clear message and changes nothing.
  function addUdhaar(phone, amount, date) {
    var customer = findCustomer(phone);
    if (customer === null) {
      return { ok: false, error: "Customer not found" };
    }
    if (!isWholeRupees(amount)) {
      return { ok: false, error: "Udhaar amount must be a whole number of rupees above 0" };
    }
    // R8: the cap is per udhaar entry, not on the total balance. Exactly 10000 is allowed.
    if (amount > 10000) {
      return { ok: false, error: "Udhaar refused: a single udhaar cannot be more than Rs 10,000" };
    }

    var newBalance = balanceOf(customer) + amount;
    if (newBalance > customer.limit) {
      return {
        ok: false,
        error: "Udhaar refused: balance would be " + newBalance +
          " rupees, above the limit of " + customer.limit + " rupees"
      };
    }

    customer.transactions.push({ type: "udhaar", amount: amount, date: date });
    return { ok: true };
  }

  // R2: amount must be a whole number of rupees above 0.
  // R5: a payment may clear the balance exactly, but never go above it.
  // R6: every refusal returns a clear message and changes nothing.
  function addPayment(phone, amount, date) {
    var customer = findCustomer(phone);
    if (customer === null) {
      return { ok: false, error: "Customer not found" };
    }
    if (!isWholeRupees(amount)) {
      return { ok: false, error: "Payment amount must be a whole number of rupees above 0" };
    }

    var balance = balanceOf(customer);
    if (amount > balance) {
      return {
        ok: false,
        error: "Payment refused: " + amount +
          " rupees is more than the balance of " + balance + " rupees"
      };
    }

    customer.transactions.push({ type: "payment", amount: amount, date: date });
    return { ok: true };
  }

  function getBalance(phone) {
    var customer = findCustomer(phone);
    if (customer === null) return 0;
    return balanceOf(customer);
  }

  // R7: hand back a copy in the shape plan.md says localStorage stores.
  function getData() {
    var saved = [];
    for (var i = 0; i < customers.length; i++) {
      var customer = customers[i];
      var transactions = [];
      for (var j = 0; j < customer.transactions.length; j++) {
        var transaction = customer.transactions[j];
        transactions.push({
          type: transaction.type,
          amount: transaction.amount,
          date: transaction.date
        });
      }
      saved.push({
        name: customer.name,
        phone: customer.phone,
        limit: customer.limit,
        transactions: transactions
      });
    }
    return { customers: saved };
  }

  return {
    addCustomer: addCustomer,
    addUdhaar: addUdhaar,
    addPayment: addPayment,
    getBalance: getBalance,
    getData: getData
  };
}

// Trim only real text, so a non-text phone can never crash the rules.
function trimText(value) {
  if (typeof value !== "string") return "";
  return value.trim();
}

// R7: saved data is restored only when every part of it is valid.
// One bad record and the whole saved list is ignored (strict all-or-nothing).
function loadCustomers(savedData) {
  var restored = readSavedCustomers(savedData);
  return restored === null ? [] : restored;
}

// Returns the saved customers, or null if any part of the saved data is invalid.
function readSavedCustomers(savedData) {
  if (savedData === null || typeof savedData !== "object" || Array.isArray(savedData)) return null;
  if (!Array.isArray(savedData.customers)) return null;

  var customers = [];
  var seenPhones = [];

  for (var i = 0; i < savedData.customers.length; i++) {
    var raw = savedData.customers[i];
    if (raw === null || typeof raw !== "object") return null;

    var name = trimText(raw.name);
    var phone = trimText(raw.phone);
    var limit = raw.limit;

    if (name === "" || phone === "") return null;
    if (!isWholeRupees(limit)) return null;
    if (seenPhones.indexOf(phone) !== -1) return null;

    var transactions = readSavedTransactions(raw.transactions);
    if (transactions === null) return null;

    seenPhones.push(phone);
    customers.push({
      name: name,
      phone: phone,
      limit: limit,
      transactions: transactions
    });
  }

  return customers;
}

// Returns the saved transactions, or null if any of them is invalid.
// Dates are kept as given, with no validation.
function readSavedTransactions(rawTransactions) {
  if (!Array.isArray(rawTransactions)) return null;

  var transactions = [];
  for (var i = 0; i < rawTransactions.length; i++) {
    var raw = rawTransactions[i];
    if (raw === null || typeof raw !== "object") return null;
    if (raw.type !== "udhaar" && raw.type !== "payment") return null;
    if (!isWholeRupees(raw.amount)) return null;

    transactions.push({
      type: raw.type,
      amount: raw.amount,
      date: raw.date
    });
  }
  return transactions;
}

// R2: amounts and limits are whole rupees, more than 0.
function isWholeRupees(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}
