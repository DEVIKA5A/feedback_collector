var API           = "http://localhost:3000";
var allFeedbacks  = [];
var selectedStars = 0;

// ---- Run on page load ----
document.addEventListener("DOMContentLoaded", function () {
  initTheme();
  initStars();
  initSearch();
  loadFeedbacks();
});

// ---- DARK / LIGHT THEME ----
function initTheme() {
  var btn  = document.getElementById("themeBtn");
  var body = document.body;

  if (localStorage.getItem("theme") === "dark") {
    body.classList.add("dark");
    btn.textContent = "☀️";
  }

  btn.addEventListener("click", function () {
    body.classList.toggle("dark");
    var isDark = body.classList.contains("dark");
    btn.textContent = isDark ? "☀️" : "🌙";
    localStorage.setItem("theme", isDark ? "dark" : "light");
  });
}

// ---- STAR RATING ----
function initStars() {
  var stars  = document.querySelectorAll(".star");
  var label  = document.getElementById("starLabel");
  var labels = ["", "Poor", "Fair", "Good", "Great", "Excellent"];

  stars.forEach(function (star) {
    star.addEventListener("mouseover", function () {
      highlightStars(parseInt(this.getAttribute("data-v")));
    });

    star.addEventListener("mouseout", function () {
      highlightStars(selectedStars);
      label.textContent = selectedStars === 0 ? "Tap to rate" : labels[selectedStars];
    });

    star.addEventListener("click", function () {
      selectedStars = parseInt(this.getAttribute("data-v"));
      highlightStars(selectedStars);
      label.textContent = labels[selectedStars];
    });
  });
}

function highlightStars(count) {
  document.querySelectorAll(".star").forEach(function (s) {
    if (parseInt(s.getAttribute("data-v")) <= count) {
      s.classList.add("lit");
    } else {
      s.classList.remove("lit");
    }
  });
}

// ---- SEARCH ----
function initSearch() {
  document.getElementById("searchBox").addEventListener("input", function () {
    var q = this.value.toLowerCase().trim();
    if (q === "") {
      renderCards(allFeedbacks);
    } else {
      var filtered = allFeedbacks.filter(function (fb) {
        return fb.name.toLowerCase().includes(q) || fb.message.toLowerCase().includes(q);
      });
      renderCards(filtered);
    }
  });
}

// ---- STATUS MESSAGE ----
function showStatus(msg, type) {
  var box       = document.getElementById("statusBox");
  box.textContent = msg;
  box.className   = "status-box " + type;
  setTimeout(function () {
    box.textContent = "";
    box.className   = "status-box";
  }, 4000);
}

// ---- SUBMIT FEEDBACK → POST /addFeedback ----
function submitFeedback() {
  var nameVal = document.getElementById("nameInput").value.trim();
  var msgVal  = document.getElementById("msgInput").value.trim();
  var btn     = document.getElementById("submitBtn");

  if (nameVal === "") {
    showStatus("⚠ Please enter your name.", "err");
    document.getElementById("nameInput").focus();
    return;
  }
  if (msgVal === "") {
    showStatus("⚠ Please write your feedback message.", "err");
    document.getElementById("msgInput").focus();
    return;
  }

  btn.disabled = true;
  document.getElementById("btnText").textContent = "Submitting...";

  fetch(API + "/addFeedback", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ name: nameVal, message: msgVal, rating: selectedStars })
  })
  .then(function (res) {
    if (!res.ok) { throw new Error("Error " + res.status); }
    return res.json();
  })
  .then(function () {
    document.getElementById("nameInput").value = "";
    document.getElementById("msgInput").value  = "";
    selectedStars = 0;
    highlightStars(0);
    document.getElementById("starLabel").textContent = "Tap to rate";
    showStatus("✓ Feedback submitted successfully! Thank you.", "ok");
    loadFeedbacks();
  })
  .catch(function () {
    showStatus("✗ Cannot reach server. Is the backend running on port 3000?", "err");
  })
  .finally(function () {
    btn.disabled = false;
    document.getElementById("btnText").textContent = "Submit Feedback";
  });
}

// ---- LOAD FEEDBACKS → GET /feedbacks ----
function loadFeedbacks() {
  fetch(API + "/feedbacks")
  .then(function (res) {
    if (!res.ok) { throw new Error("Fetch failed"); }
    return res.json();
  })
  .then(function (data) {
    allFeedbacks = data;
    renderCards(allFeedbacks);
    var count = allFeedbacks.length;
    document.getElementById("navCounter").textContent = count + (count === 1 ? " response" : " responses");
    document.getElementById("countPill").textContent  = count;
  })
  .catch(function () {
    document.getElementById("cardsGrid").innerHTML =
      '<p style="color:var(--text-sub);padding:16px;font-size:0.9rem;">⚠ Could not load feedbacks. Make sure the backend is running on port 3000.</p>';
  });
}

// ---- RENDER CARDS ----
function renderCards(list) {
  var grid  = document.getElementById("cardsGrid");
  var empty = document.getElementById("emptyState");

  document.getElementById("countPill").textContent = list.length;

  if (list.length === 0) {
    grid.innerHTML = "";
    empty.classList.add("visible");
    return;
  }

  empty.classList.remove("visible");

  var html = "";
  for (var i = 0; i < list.length; i++) {
    var fb      = list[i];
    var initial = fb.name ? fb.name.charAt(0).toUpperCase() : "?";
    var stars   = buildStars(fb.rating);
    var date    = fb.createdAt ? formatDate(fb.createdAt) : "";

    html +=
      '<div class="fb-card" id="card-' + fb._id + '">' +
        '<div class="card-top">' +
          '<div class="card-avatar">' + initial + '</div>' +
          '<div>' +
            '<div class="card-name">' + escapeHtml(fb.name) + '</div>' +
            (date ? '<div class="card-date">' + date + '</div>' : '') +
          '</div>' +
        '</div>' +
        (stars ? '<div class="card-stars">' + stars + '</div>' : '') +
        '<div class="card-msg">' + escapeHtml(fb.message) + '</div>' +
        '<button class="del-btn" onclick="deleteFeedback(\'' + fb._id + '\')">✕ Delete</button>' +
      '</div>';
  }

  grid.innerHTML = html;
}

// ---- BUILD STAR DISPLAY ----
function buildStars(rating) {
  if (!rating || rating < 1) { return ""; }
  var out = "";
  for (var i = 1; i <= 5; i++) { out += i <= rating ? "★" : "☆"; }
  return out;
}

// ---- DELETE FEEDBACK → DELETE /feedback/:id ----
function deleteFeedback(id) {
  if (!confirm("Are you sure you want to delete this feedback?")) { return; }

  var card = document.getElementById("card-" + id);
  if (card) {
    card.style.transition = "opacity 0.3s, transform 0.3s";
    card.style.opacity    = "0";
    card.style.transform  = "scale(0.92)";
  }

  fetch(API + "/feedback/" + id, { method: "DELETE" })
  .then(function (res) {
    if (!res.ok) { throw new Error("Delete failed"); }
    return res.json();
  })
  .then(function () {
    setTimeout(function () { loadFeedbacks(); }, 320);
  })
  .catch(function () {
    if (card) { card.style.opacity = "1"; card.style.transform = "scale(1)"; }
    showStatus("✗ Could not delete. Check if the backend is running.", "err");
  });
}

// ---- FORMAT DATE ----
function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch (e) { return ""; }
}

// ---- ESCAPE HTML (prevent XSS) ----
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}