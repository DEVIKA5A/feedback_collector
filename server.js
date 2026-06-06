var express  = require("express");
var mongoose = require("mongoose");
var cors     = require("cors");

var app  = express();
var PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// ---- MongoDB Connection ----
// Using local MongoDB. If you want cloud (Atlas), replace the URI below.
var MONGO_URI = "mongodb://127.0.0.1:27017/feedbackDB";

mongoose.connect(MONGO_URI)
  .then(function () {
    console.log("Connected to MongoDB successfully!");
  })
  .catch(function (err) {
    console.log("MongoDB connection failed:", err.message);
    console.log("Make sure MongoDB is installed and running.");
  });

// ---- Schema & Model ----
var feedbackSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    rating:  { type: Number, default: 0, min: 0, max: 5 }
  },
  { timestamps: true }
);

var Feedback = mongoose.model("Feedback", feedbackSchema);

// ---- ROUTES ----

// Health check
app.get("/", function (req, res) {
  res.json({ message: "Feedback Collector API is running!" });
});

// POST /addFeedback — Save new feedback
app.post("/addFeedback", function (req, res) {
  var name    = req.body.name;
  var message = req.body.message;
  var rating  = req.body.rating || 0;

  if (!name || !message) {
    return res.status(400).json({ error: "Name and message are required." });
  }

  var newFeedback = new Feedback({ name: name, message: message, rating: rating });

  newFeedback.save()
    .then(function (saved) {
      console.log("New feedback saved:", saved.name);
      res.status(201).json({ success: true, feedback: saved });
    })
    .catch(function (err) {
      console.log("Save error:", err.message);
      res.status(500).json({ error: "Failed to save feedback." });
    });
});

// GET /feedbacks — Get all feedbacks
app.get("/feedbacks", function (req, res) {
  Feedback.find().sort({ createdAt: -1 })
    .then(function (feedbacks) {
      res.json(feedbacks);
    })
    .catch(function (err) {
      console.log("Fetch error:", err.message);
      res.status(500).json({ error: "Failed to fetch feedbacks." });
    });
});

// DELETE /feedback/:id — Delete one feedback
app.delete("/feedback/:id", function (req, res) {
  var id = req.params.id;

  Feedback.findByIdAndDelete(id)
    .then(function (deleted) {
      if (!deleted) {
        return res.status(404).json({ error: "Feedback not found." });
      }
      console.log("Feedback deleted:", id);
      res.json({ success: true, message: "Feedback deleted." });
    })
    .catch(function (err) {
      console.log("Delete error:", err.message);
      res.status(500).json({ error: "Failed to delete feedback." });
    });
});

// ---- Start Server ----
app.listen(PORT, function () {
  console.log("Server running at http://localhost:" + PORT);
  console.log("GET    http://localhost:" + PORT + "/feedbacks");
  console.log("POST   http://localhost:" + PORT + "/addFeedback");
  console.log("DELETE http://localhost:" + PORT + "/feedback/:id");
});