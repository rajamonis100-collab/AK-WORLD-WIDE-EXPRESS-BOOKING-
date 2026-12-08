// Disable Inspect & View Source Shortcuts
document.addEventListener('keydown', function(e) {
  if (e.keyCode === 123) {
    e.preventDefault();
    return false;
  }
  if (e.ctrlKey && (e.keyCode === 85 || e.keyCode === 83 || (e.shiftKey && (e.keyCode === 73 || e.keyCode === 74)))) {
    e.preventDefault();
    return false;
  }
});

const firebaseConfig = {
  apiKey: "AIzaSyA6q7EIIu1nMRP9mV791kmUXr4502zFD0I",
  authDomain: "dhl-world-wide-express.firebaseapp.com",
  databaseURL: "https://dhl-world-wide-express-default-rtdb.firebaseio.com",
  projectId: "dhl-world-wide-express",
  storageBucket: "dhl-world-wide-express.firebasestorage.app",
  messagingSenderId: "839170849192",
  appId: "1:839170849192:web:d3de23c497deb35bd8459d",
  measurementId: "G-V02JKHXFGS"
};

let isFirebaseInitialized = false;
let db = null;
let currentInvoiceData = null;
let viewingOldHistory = false;
let currentBranch = "LDA Ave 1";
let pendingBranchName = "";
let pendingActionType = "";
let pendingDeleteWaybill = "";

try {
  if (firebaseConfig.apiKey) {
    firebase.initializeApp(firebaseConfig);
    db = firebase.database();
    isFirebaseInitialized = true;
  }
} catch (e) {
  console.log("Firebase initialization error, running offline fallback mode.", e);
}

let isSignUpMode = false;

function togglePasswordVisibility() {
  const pwdInput = document.getElementById('password');
  const toggleIcon = document.getElementById('togglePassword');
  if (pwdInput.type === 'password') {
    pwdInput.type = 'text';
    toggleIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
  } else {
    pwdInput.type = 'password';
    toggleIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
  }
}

function toggleAuthMode() {
  isSignUpMode = !isSignUpMode;
  const authTitle = document.getElementById('authTitle');
  const authBtn = document.getElementById('authBtn');
  const switchText = document.getElementById('switchText');
  const switchBtn = document.getElementById('switchBtn');
  const usernameGroup = document.getElementById('usernameGroup');
  document.getElementById('msg').innerText = '';
  if (isSignUpMode) {
    authTitle.innerText = 'Admin Sign Up';
    authBtn.innerText = 'Sign Up';
    switchText.innerText = 'Already have an account?';
    switchBtn.innerText = 'Login';
    usernameGroup.style.display = 'block';
  } else {
    authTitle.innerText = 'Admin Login';
    authBtn.innerText = 'Login';
    switchText.innerText = "Don't have an account?";
    switchBtn.innerText = 'Sign Up';
    usernameGroup.style.display = 'none';
  }
}

function handleAuth() {
  const pwd = document.getElementById('password').value.trim();
  const msgEl = document.getElementById('msg');
  if (!pwd) {
    msgEl.innerText = "Please enter password!";
    return;
  }
  if (isSignUpMode) {
    const username = document.getElementById('regUsername').value.trim();
    if (!username) {
      msgEl.innerText = "Please enter username/email!";
      return;
    }
    const userData = {
      username,
      password: pwd
    };
    if (isFirebaseInitialized && db) {
      db.ref('users/' + username.replace(/[.#$[\]]/g, '_')).set(userData, (error) => {
        if (error) {
          msgEl.style.color = 'red';
          msgEl.innerText = "Sign up failed!";
        } else {
          msgEl.style.color = 'green';
          msgEl.innerText = "Sign up successful! Please login.";
          setTimeout(() => {
            toggleAuthMode();
          }, 1500);
        }
      });
    } else {
      let users = JSON.parse(localStorage.getItem('worldwide_users')) || [];
      if (users.some(u => u.username === username)) {
        msgEl.style.color = 'red';
        msgEl.innerText = "Username already exists!";
        return;
      }
      users.push(userData);
      localStorage.setItem('worldwide_users', JSON.stringify(users));
      msgEl.style.color = 'green';
      msgEl.innerText = "Sign up successful! Please login.";
      setTimeout(() => {
        toggleAuthMode();
      }, 1500);
    }
  } else {
    if (pwd === "raja monis 100 @") {
      localStorage.setItem('worldwide_is_logged_in', 'true');
      localStorage.setItem('worldwide_saved_password', pwd);
      document.getElementById("loginScreen").style.display = "none";
      document.getElementById("mainMenu").style.display = "flex";
      return;
    }
    if (isFirebaseInitialized && db) {
      db.ref('users').once('value', (snapshot) => {
        const users = snapshot.val();
        let found = false;
        if (users) {
          for (let key in users) {
            if (users[key].password === pwd) {
              found = true;
              break;
            }
          }
        }
        if (found) {
          localStorage.setItem('worldwide_is_logged_in', 'true');
          localStorage.setItem('worldwide_saved_password', pwd);
          document.getElementById("loginScreen").style.display = "none";
          document.getElementById("mainMenu").style.display = "flex";
        } else {
          msgEl.style.color = 'red';
          msgEl.innerText = "Wrong Password or Account not found!";
        }
      });
    } else {
      let users = JSON.parse(localStorage.getItem('worldwide_users')) || [];
      let foundUser = users.find(u => u.password === pwd);
      if (foundUser) {
        localStorage.setItem('worldwide_is_logged_in', 'true');
        localStorage.setItem('worldwide_saved_password', pwd);
        document.getElementById("loginScreen").style.display = "none";
        document.getElementById("mainMenu").style.display = "flex";
      } else {
        msgEl.style.color = 'red';
        msgEl.innerText = "Wrong Password!";
      }
    }
  }
}

function logoutAdmin() {
  localStorage.removeItem('worldwide_is_logged_in');
  location.reload();
}

function updateBranchHeaderDetails() {
  let addr = "",
    email = "",
    contact = "";
  if (currentBranch === 'ALI town') {
    addr = "Ali town tirmizi plaza oringe line station main raiwind road Lahore";
    email = "";
    contact = "03228073938";
  } else if (currentBranch === 'Shalimar') {
    addr = "Sardar point Dahrampura Lahore";
    email = "";
    contact = "03228073938/03101469911";
  } else {
    addr = "LDA Ave 1 main raiwind road Lahore";
    email = "rajarabnwaz100@gmail.com";
    contact = "03228073938 / 03101469911";
  }
  updateText('outBranchAddr', addr);
  updateText('outBranchContact', contact);
  const emailElements = document.querySelectorAll('.outBranchEmail');
  emailElements.forEach(el => {
    if (email === "") {
      el.style.display = 'none';
      el.innerText = '';
    } else {
      el.style.display = 'block';
      el.innerText = email;
    }
  });
}

function getBranchPassword(branchName) {
  if (branchName === 'LDA Ave 1') return "raja100";
  if (branchName === 'ALI town') return "Ahmed 321";
  if (branchName === 'Shalimar') return "Shalimar 321";
  return "";
}

function getUnlockedBranchPasswordsMap() {
  try {
    return JSON.parse(localStorage.getItem('worldwide_unlocked_branch_passes')) || {};
  } catch (e) {
    return {};
  }
}

function saveUnlockedBranchPassword(branchName, pass) {
  const map = getUnlockedBranchPasswordsMap();
  map[branchName] = pass;
  localStorage.setItem('worldwide_unlocked_branch_passes', JSON.stringify(map));
  localStorage.setItem('worldwide_last_branch', branchName);
}

function activateBranchSession(branchName) {
  currentBranch = branchName;
  localStorage.setItem('worldwide_last_branch', branchName);
  document.getElementById("mainMenu").style.display = "none";
  document.getElementById("branchPasswordScreen").style.display = "none";
  document.getElementById("actionPasswordScreen").style.display = "none";
  document.getElementById("mainContent").style.display = "block";
  document.getElementById("branchTitleHeader").innerText = "AK WORLD WIDE EXPRESS ADMIN (" + currentBranch + ")";
  updateBranchHeaderDetails();

  const oldHistWrapper = document.getElementById("oldHistoryBtnWrapper");
  if (oldHistWrapper) {
    oldHistWrapper.style.display = currentBranch === "LDA Ave 1" ? "block" : "none";
  }
  viewingOldHistory = false;
  refreshCurrentHistoryView();
}

function openBranchPasswordPage(branchName) {
  pendingBranchName = branchName;
  const savedMap = getUnlockedBranchPasswordsMap();
  const savedPass = savedMap[branchName] || "";

  document.getElementById("mainMenu").style.display = "none";
  document.getElementById("branchPassTitle").innerText = branchName.toUpperCase();
  document.getElementById("branchPassSubtitle").innerText = savedPass
    ? "Saved password auto-filled for " + branchName
    : "Enter password for " + branchName;
  document.getElementById("branchPassMsg").innerText = "";

  const inputEl = document.getElementById("branchPasswordInput");
  inputEl.value = savedPass;
  document.getElementById("branchPasswordScreen").style.display = "flex";
  setTimeout(() => inputEl.focus(), 50);
}

function cancelBranchPasswordPage() {
  pendingBranchName = "";
  document.getElementById("branchPasswordInput").value = "";
  document.getElementById("branchPassMsg").innerText = "";
  document.getElementById("branchPasswordScreen").style.display = "none";
  document.getElementById("mainMenu").style.display = "flex";
}

function verifyBranchPassword() {
  const enteredPass = document.getElementById("branchPasswordInput").value.trim();
  const requiredPass = getBranchPassword(pendingBranchName);
  const msgEl = document.getElementById("branchPassMsg");

  if (!enteredPass) {
    msgEl.innerText = "Please enter branch password!";
    return;
  }
  if (enteredPass !== requiredPass) {
    msgEl.innerText = "Incorrect Password!";
    return;
  }

  saveUnlockedBranchPassword(pendingBranchName, enteredPass);
  activateBranchSession(pendingBranchName);
}

function backToMenu() {
  document.getElementById("mainContent").style.display = "none";
  document.getElementById("branchPasswordScreen").style.display = "none";
  document.getElementById("actionPasswordScreen").style.display = "none";
  document.getElementById("mainMenu").style.display = "flex";
}

/* Dedicated Password Page for Old History & Delete */
function openOldHistoryPasswordPage() {
  if (currentBranch !== "LDA Ave 1") {
    alert("Old History is only accessible on the LDA Ave 1 branch.");
    return;
  }
  pendingActionType = "old_history";
  pendingDeleteWaybill = "";
  document.getElementById("actionPassTitle").innerText = "OLD HISTORY PASSWORD";
  document.getElementById("actionPassSubtitle").innerText = "Enter password to view old history";
  document.getElementById("actionPassConfirmBtn").innerText = "View Old History";
  document.getElementById("actionPassConfirmBtn").style.background = "#007bff";
  const inputEl = document.getElementById("actionPasswordInput");
  inputEl.value = "";
  document.getElementById("actionPassMsg").innerText = "";
  document.getElementById("actionPasswordScreen").style.display = "flex";
  setTimeout(() => inputEl.focus(), 50);
}

function deleteHistoryItem(waybill) {
  pendingActionType = "delete_record";
  pendingDeleteWaybill = waybill;
  document.getElementById("actionPassTitle").innerText = "DELETE RECORD PASSWORD";
  document.getElementById("actionPassSubtitle").innerText = "Enter password to delete waybill #" + waybill;
  document.getElementById("actionPassConfirmBtn").innerText = "Delete Record";
  document.getElementById("actionPassConfirmBtn").style.background = "#dc3545";
  const inputEl = document.getElementById("actionPasswordInput");
  inputEl.value = "";
  document.getElementById("actionPassMsg").innerText = "";
  document.getElementById("actionPasswordScreen").style.display = "flex";
  setTimeout(() => inputEl.focus(), 50);
}

function closeActionPasswordPage() {
  pendingActionType = "";
  pendingDeleteWaybill = "";
  document.getElementById("actionPasswordInput").value = "";
  document.getElementById("actionPassMsg").innerText = "";
  document.getElementById("actionPasswordScreen").style.display = "none";
}

function verifyActionPassword() {
  const pass = document.getElementById("actionPasswordInput").value.trim();
  const msgEl = document.getElementById("actionPassMsg");

  if (!pass) {
    msgEl.innerText = "Please enter password!";
    return;
  }

  if (pendingActionType === "old_history") {
    if (pass !== "raja monis 100") {
      msgEl.innerText = "Incorrect Password! Old history access denied.";
      return;
    }
    viewingOldHistory = true;
    closeActionPasswordPage();
    refreshCurrentHistoryView();
  } else if (pendingActionType === "delete_record") {
    if (pass !== "0310@raja") {
      msgEl.innerText = "Incorrect Password! Deletion cancelled.";
      return;
    }
    const targetWaybill = pendingDeleteWaybill;
    closeActionPasswordPage();
    if (isFirebaseInitialized && db) {
      db.ref('slips/' + targetWaybill).remove();
    } else {
      let history = JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
      history = history.filter(r => r.waybill !== targetWaybill);
      localStorage.setItem('worldwide_slips_history', JSON.stringify(history));
      refreshCurrentHistoryView();
    }
  }
}

function addDescriptionNewLine() {
  const area = document.getElementById('inProdDetails');
  area.value += '\n';
  area.focus();
  updateSlip();
}

function setAutomaticDate() {
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, '0');
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const yy = String(today.getFullYear()).slice(-2);
  document.getElementById('inDate').value = `${dd}/${mm}/${yy}`;
}

function getTodayDateStr() {
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, '0');
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const yy = String(today.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

function refreshCurrentHistoryView() {
  let history = window.cachedHistory || JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
  const todayStr = getTodayDateStr();
  if (viewingOldHistory) {
    if (currentBranch === "LDA Ave 1") {
      const oldHistory = history.filter(item => item.date !== todayStr);
      displayHistory(oldHistory);
    } else {
      displayHistory([]);
    }
  } else {
    const todayHistory = history.filter(item => item.date === todayStr);
    displayHistory(todayHistory);
  }
}

function showTodayHistory() {
  viewingOldHistory = false;
  refreshCurrentHistoryView();
}

function setAutomaticWaybill() {
  if (isFirebaseInitialized && db) {
    db.ref('counter/lastWaybill').once('value', (snapshot) => {
      let lastWaybill = snapshot.val();
      if (!lastWaybill) {
        lastWaybill = "122220000";
        db.ref('counter/lastWaybill').set(lastWaybill);
      }
      document.getElementById('inWaybill').value = lastWaybill;
      updateSlip();
    });
  } else {
    let lastWaybill = localStorage.getItem('worldwide_last_waybill');
    if (!lastWaybill) {
      lastWaybill = "122220000";
      localStorage.setItem('worldwide_last_waybill', lastWaybill);
    }
    document.getElementById('inWaybill').value = lastWaybill;
    updateSlip();
  }
}

function updateText(className, textValue) {
  let elements = document.querySelectorAll('.' + className);
  elements.forEach(el => {
    el.innerText = textValue || '';
  });
}

function updateSlip() {
  updateBranchHeaderDetails();
  const service = document.getElementById('inService').value;
  let badgeElements = document.querySelectorAll('.outServiceHeader');
  badgeElements.forEach(el => {
    if (service === "") {
      el.innerHTML = '';
    } else {
      el.innerHTML = `<img src="${service}.png" alt="${service}" onerror="this.onerror=null; this.src='${service.toLowerCase()}.png';">`;
    }
  });
  const waybillVal = document.getElementById('inWaybill').value;
  const docTypeVal = document.getElementById('inDocType').value;
  let docTypeText = "";
  if (docTypeVal === "Docs") {
    docTypeText = "DOX";
  } else if (docTypeVal === "Non-Docs") {
    docTypeText = "NON-DOX";
  }
  updateText('outDocTypeLabel', docTypeText);

  const trackingVal = document.getElementById('inTracking').value.trim();
  const trackingRows = document.querySelectorAll('.tracking-row');
  trackingRows.forEach(row => {
    row.style.display = trackingVal !== "" ? 'flex' : 'none';
  });
  updateText('outTracking', trackingVal);
  updateText('outDate2', document.getElementById('inDate').value);
  updateText('outShipName', document.getElementById('inShipName').value);
  updateText('outShipCNIC', document.getElementById('inShipCNIC').value);
  updateText('outShipAddr', document.getElementById('inShipAddr').value);
  updateText('outShipContact', document.getElementById('inShipContact').value);
  updateText('outRecName', document.getElementById('inRecName').value);

  const recAddr = document.getElementById('inRecAddr').value.trim();
  const recCity = document.getElementById('inRecCity').value.trim();
  const recPostal = document.getElementById('inRecPostal').value.trim();
  const recCountry = document.getElementById('inRecCountry').value.trim().toUpperCase();
  let cityPostalLine = [recCity, recPostal].filter(Boolean).join(' - ');
  let recAddrElements = document.querySelectorAll('.outRecAddr');
  recAddrElements.forEach(el => {
    el.innerHTML = '';
    let addrPart = recAddr + (cityPostalLine ? (recAddr ? '<br>' : '') + cityPostalLine : '');
    if (addrPart) {
      let div = document.createElement('div');
      div.innerHTML = addrPart;
      el.appendChild(div);
    }
    if (recCountry) {
      let countryDiv = document.createElement('div');
      countryDiv.style.fontWeight = 'bold';
      countryDiv.style.fontSize = '12.5px';
      countryDiv.style.textTransform = 'uppercase';
      countryDiv.innerText = recCountry;
      el.appendChild(countryDiv);
    }
  });

  updateText('outRecContact', document.getElementById('inRecContact').value);
  let prodVal = document.getElementById('inProdDetails').value;
  let slipProdVal = prodVal ? prodVal.replace(/[\r\n]+/g, ' ') : '';
  updateText('outProdDetails', slipProdVal);
  updateText('outNTN', document.getElementById('inNTN').value);

  let rawValue = document.getElementById('inValue').value.trim();
  rawValue = rawValue.replace(/\$/g, '');
  if (rawValue !== "") {
    rawValue = '$' + rawValue;
  }
  updateText('outValue', rawValue);
  updateText('outPieces', document.getElementById('inPieces').value);
  updateText('outQty', document.getElementById('inQty').value);
  updateText('outVol', document.getElementById('inVol').value);
  updateText('outWt', document.getElementById('inWt').value);
  updateText('outPrice', document.getElementById('inPrice').value);

  if (waybillVal) {
    try {
      JsBarcode(".barcode-svg-1", waybillVal, {
        format: "CODE128",
        lineColor: "#000",
        width: 1.5,
        height: 35,
        displayValue: true,
        fontSize: 12,
        margin: 0
      });
      JsBarcode(".barcode-svg-2", waybillVal, {
        format: "CODE128",
        lineColor: "#000",
        width: 1.5,
        height: 35,
        displayValue: true,
        fontSize: 12,
        margin: 0
      });
    } catch (e) {
      console.log(e);
    }
  }
}

function ensureValueBeforeBooking() {
  const valInput = document.getElementById('inValue');
  const cleaned = valInput.value.replace(/\$/g, '').trim();
  if (!cleaned) {
    alert("Pehle Value ($) likhein, uske bina booking save nahi hogi!");
    valInput.style.borderColor = "red";
    valInput.focus();
    return false;
  }
  valInput.style.borderColor = "#ccc";
  return true;
}

function sendWhatsAppSlip(waybill) {
  let history = window.cachedHistory || JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
  const item = history.find(r => r.waybill === waybill);
  if (!item) return;
  let defaultPhone = item.shipContact || '';
  let userPhone = prompt("Enter WhatsApp number (Shipper contact pre-filled, you can edit):", defaultPhone);
  if (userPhone === null) return;
  let cleanPhone = userPhone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '92' + cleanPhone.substring(1);
  } else if (!cleanPhone.startsWith('92') && cleanPhone.length === 10) {
    cleanPhone = '92' + cleanPhone;
  }
  let cleanProdDetails = item.prodDetails ? item.prodDetails.replace(/[\r\n]+/g, ' ') : '---';
  const message = `*AK WORLD WIDE EXPRESS - Shipment Details*\n\n` + `Waybill: *${item.waybill}*\n` + `Branch: *${item.branch || 'LDA Ave 1'}*\n` + `Service: *${item.service}*\n` + `Type: *${item.docType || '---'}*\n` + `Date: ${item.date}\n` + `Shipper: ${item.shipName || '---'} (${item.shipContact || '---'})\n` + `Receiver: ${item.recName} (${item.recCity || ''})\n` + `Destination: *${item.recCountry ? item.recCountry.toUpperCase() : '---'}*\n` + `Weight: ${item.wt || '---'} kg\n` + `Pieces: ${item.pieces || '---'}\n` + `Qty: ${item.qty || '1'}\n` + `Price: ${item.price || '---'}\n` + `Product Details: ${cleanProdDetails}\n\n` + `Thank you for shipping with AK World Wide Express!`;
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank');
}

function sendWhatsAppInvoice() {
  if (!currentInvoiceData) return;
  let defaultPhone = currentInvoiceData.shipContact || '';
  let userPhone = prompt("Enter WhatsApp number (Shipper contact pre-filled, you can edit):", defaultPhone);
  if (userPhone === null) return;
  let cleanPhone = userPhone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '92' + cleanPhone.substring(1);
  } else if (!cleanPhone.startsWith('92') && cleanPhone.length === 10) {
    cleanPhone = '92' + cleanPhone;
  }
  const invNum = document.getElementById('invWaybillInput').value || currentInvoiceData.waybill;
  const totalVal = currentInvoiceData.value ? (currentInvoiceData.value.startsWith('$') ? currentInvoiceData.value : '$' + currentInvoiceData.value) : '---';
  const message = `*AHMED LCS - GIFT PROFORMA INVOICE*\n\n` + `Invoice Number: *${invNum}*\n` + `Date: ${currentInvoiceData.date}\n` + `Shipper: ${currentInvoiceData.shipName || '---'} (${currentInvoiceData.shipContact || '---'})\n` + `Consignee: ${currentInvoiceData.recName || '---'} (${currentInvoiceData.recContact || '---'})\n` + `Pieces: ${currentInvoiceData.pieces || '---'}\n` + `Qty: ${currentInvoiceData.qty || '1'}\n` + `Total Weight: ${currentInvoiceData.wt || '---'} kg\n` + `Invoice Total: ${totalVal}\n` + `Product: ${currentInvoiceData.prodDetails || '---'}\n\n` + `Thank you for shipping with Ahmed LCS!`;
  const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  window.open(waUrl, '_blank');
}

function triggerMobilePrint() {
  if (!ensureValueBeforeBooking()) return;
  updateSlip();
  if (isFirebaseInitialized && db) {
    db.ref('counter/lastWaybill').transaction(function(currentValue) {
      let currentNum = currentValue ? parseInt(currentValue) : 122220000;
      return String(currentNum + 1);
    }, function(error, committed, snapshot) {
      if (error || !committed) {
        localPrintIncrement();
      } else {
        let freshWaybill = snapshot.val();
        document.getElementById('inWaybill').value = freshWaybill;
        updateSlip();
        saveToHistoryWithWaybill(freshWaybill);
        window.print();
      }
    });
  } else {
    localPrintIncrement();
  }
}

function localPrintIncrement() {
  if (!ensureValueBeforeBooking()) return;
  let currentWaybill = parseInt(document.getElementById('inWaybill').value) || 122220000;
  let nextWaybill = String(currentWaybill + 1);
  document.getElementById('inWaybill').value = nextWaybill;
  localStorage.setItem('worldwide_last_waybill', nextWaybill);
  updateSlip();
  saveToHistoryWithWaybill(nextWaybill);
  window.print();
}

function saveToHistoryWithWaybill(waybillNum) {
  if (!ensureValueBeforeBooking()) return;
  const record = {
    waybill: waybillNum,
    branch: currentBranch,
    tracking: document.getElementById('inTracking').value,
    date: document.getElementById('inDate').value,
    service: document.getElementById('inService').value,
    docType: document.getElementById('inDocType').value,
    shipName: document.getElementById('inShipName').value,
    shipAddr: document.getElementById('inShipAddr').value,
    shipContact: document.getElementById('inShipContact').value,
    shipCNIC: document.getElementById('inShipCNIC').value,
    recName: document.getElementById('inRecName').value,
    recAddr: document.getElementById('inRecAddr').value,
    recCity: document.getElementById('inRecCity').value,
    recPostal: document.getElementById('inRecPostal').value,
    recCountry: document.getElementById('inRecCountry').value.trim().toUpperCase(),
    recContact: document.getElementById('inRecContact').value,
    prodDetails: document.getElementById('inProdDetails').value,
    value: document.getElementById('inValue').value.trim(),
    ntn: document.getElementById('inNTN').value,
    pieces: document.getElementById('inPieces').value,
    qty: document.getElementById('inQty').value,
    vol: document.getElementById('inVol').value,
    wt: document.getElementById('inWt').value,
    price: document.getElementById('inPrice').value,
    timestamp: Date.now()
  };
  if (isFirebaseInitialized && db) {
    db.ref('slips/' + record.waybill).set(record);
  } else {
    let history = JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
    const existingIndex = history.findIndex(item => item.waybill === record.waybill);
    if (existingIndex > -1) {
      history[existingIndex] = record;
    } else {
      history.unshift(record);
    }
    localStorage.setItem('worldwide_slips_history', JSON.stringify(history));
    refreshCurrentHistoryView();
  }
}

function initHistoryListener() {
  if (isFirebaseInitialized && db) {
    db.ref('slips').on('value', (snapshot) => {
      const data = snapshot.val();
      let history = [];
      if (data) {
        history = Object.values(data).sort((a, b) => b.timestamp - a.timestamp);
      }
      window.cachedHistory = history;
      refreshCurrentHistoryView();
    });
  } else {
    let history = JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
    window.cachedHistory = history;
    refreshCurrentHistoryView();
  }
}

function displayHistory(historyToDisplay = null) {
  let history = historyToDisplay !== null ? historyToDisplay : (window.cachedHistory || JSON.parse(localStorage.getItem('worldwide_slips_history')) || []);
  const tbody = document.getElementById('historyTableBody');
  tbody.innerHTML = '';
  if (history.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#777;">No records found</td></tr>';
    return;
  }
  history.forEach((item) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${item.waybill}</b></td>
      <td>${item.date}</td>
      <td>${item.recName || '---'}</td>
      <td><span style="font-weight:bold; font-size:11px; border:1px solid #333; padding:1px 4px;">${item.service}</span></td>
      <td>${item.wt ? item.wt + ' kg' : '---'} (${item.pieces || 0} Pc / ${item.qty || 1} Qty)</td>
      <td><b>${item.price || '---'}</b></td>
      <td>
        <button class="btn-action btn-invoice" onclick="openInvoiceModal('${item.waybill}')">Invoice Form</button>
        <button class="btn-action btn-print" onclick="printHistoryItem('${item.waybill}')">Print</button>
        <button class="btn-action btn-whatsapp" onclick="sendWhatsAppSlip('${item.waybill}')">WhatsApp</button>
        <button class="btn-action btn-delete" onclick="deleteHistoryItem('${item.waybill}')">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function openInvoiceModal(waybill) {
  let history = window.cachedHistory || JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
  const item = history.find(r => r.waybill === waybill);
  if (!item) return;
  currentInvoiceData = item;
  document.getElementById('invShipName').innerText = item.shipName || '';
  document.getElementById('invShipAddr').innerText = item.shipAddr || '';
  document.getElementById('invShipCNIC').innerText = item.shipCNIC || '';
  document.getElementById('invRecName').innerText = item.recName || '';
  let fullRecAddr = item.recAddr || '';
  let cityPostal = [item.recCity, item.recPostal].filter(Boolean).join(' - ');
  if (cityPostal) fullRecAddr += (fullRecAddr ? '\n' : '') + cityPostal;
  let invRecAddrEl = document.getElementById('invRecAddr');
  invRecAddrEl.innerHTML = '';
  if (fullRecAddr) {
    let div = document.createElement('div');
    div.innerText = fullRecAddr;
    invRecAddrEl.appendChild(div);
  }
  if (item.recCountry) {
    let countryDiv = document.createElement('div');
    countryDiv.style.fontWeight = 'bold';
    countryDiv.style.fontSize = '11px';
    countryDiv.style.textTransform = 'uppercase';
    countryDiv.innerText = item.recCountry.toUpperCase();
    invRecAddrEl.appendChild(countryDiv);
  }
  document.getElementById('invRecContact').innerText = item.recContact || '';
  document.getElementById('invDate').innerText = item.date || '';
  document.getElementById('invWaybillInput').value = '';
  document.getElementById('invUndertakingWaybillInput').value = '';
  document.getElementById('invPieces').innerText = item.pieces || '';
  document.getElementById('invWt').innerText = (item.wt ? item.wt + ' kg' : '');
  document.getElementById('invProdDetails').innerText = item.prodDetails || '';
  document.getElementById('invPiecesQty').innerText = item.qty || item.pieces || '1';
  let unitVal = item.value || '';
  if (unitVal && !unitVal.startsWith('$')) unitVal = '$' + unitVal;
  document.getElementById('invValueUnit').innerText = unitVal;
  document.getElementById('invSubtotal').innerText = unitVal;
  document.getElementById('invInvoiceTotal').innerText = unitVal;
  document.getElementById('invoiceModal').style.display = 'block';
}

function closeInvoiceModal() {
  document.getElementById('invoiceModal').style.display = 'none';
}

function printInvoiceForm() {
  document.body.classList.add('invoice-print-mode');
  window.print();
  setTimeout(() => {
    document.body.classList.remove('invoice-print-mode');
  }, 500);
}

function printHistoryItem(waybill) {
  let history = window.cachedHistory || JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
  const item = history.find(r => r.waybill === waybill);
  if (!item) return;
  const currentWaybill = document.getElementById('inWaybill').value;
  document.getElementById('inWaybill').value = item.waybill;
  document.getElementById('inTracking').value = item.tracking || '';
  document.getElementById('inDate').value = item.date;
  document.getElementById('inService').value = item.service;
  document.getElementById('inDocType').value = item.docType;
  document.getElementById('inShipName').value = item.shipName;
  document.getElementById('inShipAddr').value = item.shipAddr;
  document.getElementById('inShipContact').value = item.shipContact;
  document.getElementById('inShipCNIC').value = item.shipCNIC || '';
  document.getElementById('inRecName').value = item.recName;
  document.getElementById('inRecAddr').value = item.recAddr || '';
  document.getElementById('inRecCity').value = item.recCity || '';
  document.getElementById('inRecPostal').value = item.recPostal || '';
  document.getElementById('inRecCountry').value = (item.recCountry || '').toUpperCase();
  document.getElementById('inRecContact').value = item.recContact;
  document.getElementById('inProdDetails').value = item.prodDetails;
  document.getElementById('inValue').value = item.value;
  document.getElementById('inNTN').value = item.ntn;
  document.getElementById('inPieces').value = item.pieces;
  document.getElementById('inQty').value = item.qty || '1';
  document.getElementById('inVol').value = item.vol;
  document.getElementById('inWt').value = item.wt;
  document.getElementById('inPrice').value = item.price;
  updateSlip();
  setTimeout(() => {
    window.print();
    document.getElementById('inWaybill').value = currentWaybill;
    updateSlip();
  }, 100);
}

function filterHistory() {
  const query = document.getElementById('searchHistory').value.toLowerCase().trim();
  let history = window.cachedHistory || JSON.parse(localStorage.getItem('worldwide_slips_history')) || [];
  const todayStr = getTodayDateStr();
  let activeHistoryPool = viewingOldHistory ? (currentBranch === "LDA Ave 1" ? history.filter(item => item.date !== todayStr) : []) : history.filter(item => item.date === todayStr);
  if (query === '') {
    displayHistory(activeHistoryPool);
    return;
  }
  const filtered = activeHistoryPool.filter(item => {
    return item.waybill.toLowerCase().includes(query) || (item.recName && item.recName.toLowerCase().includes(query));
  });
  displayHistory(filtered);
}

window.onload = function() {
  const savedPwd = localStorage.getItem('worldwide_saved_password');
  if (savedPwd) {
    document.getElementById('password').value = savedPwd;
  }
  document.getElementById('password').addEventListener('input', function() {
    localStorage.setItem('worldwide_saved_password', this.value);
  });
  if (localStorage.getItem('worldwide_is_logged_in') === 'true') {
    document.getElementById("loginScreen").style.display = "none";
    const lastBranch = localStorage.getItem('worldwide_last_branch');
    const unlockedMap = getUnlockedBranchPasswordsMap();
    if (lastBranch && unlockedMap[lastBranch] === getBranchPassword(lastBranch)) {
      activateBranchSession(lastBranch);
    } else {
      document.getElementById("mainMenu").style.display = "flex";
    }
  }
  setAutomaticDate();
  setAutomaticWaybill();
  initHistoryListener();
  const inputs = document.querySelectorAll('input, textarea, select');
  inputs.forEach(input => {
    input.addEventListener('input', updateSlip);
    input.addEventListener('keyup', updateSlip);
    input.addEventListener('change', updateSlip);
  });
  document.getElementById('inValue').addEventListener('input', function() {
    if (this.value.replace(/\$/g, '').trim() !== '') {
      this.style.borderColor = '#ccc';
    }
  });
  updateSlip();
};
