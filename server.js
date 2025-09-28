import express from "express";
import multer from "multer";
import sqlite3 from "sqlite3";
import { open } from "sqlite";
import axios from "axios";
import path from "path";
import { fileURLToPath } from "url";

// Telegram config
const TELEGRAM_BOT_TOKEN = "8466271055:AAFJHcvJ3WR2oAI7g1Xky2760qLgM68WXMM";
const TELEGRAM_CHAT_ID = "-1003016973887";

// Setup paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Serve static files
app.use(express.static(path.join(__dirname, "public")));

// Multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "public/uploads/"),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

// Setup DB
let db;
(async () => {
  db = await open({
    filename: "./db.sqlite",
    driver: sqlite3.Database,
  });
  await db.exec(
    "CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT UNIQUE, image TEXT)"
  );
})();

// Upload route
app.post("/upload", upload.single("image"), async (req, res) => {
  const { title } = req.body;
  const imagePath = `/uploads/${req.file.filename}`;

  try {
    // Check duplicate title
    const existing = await db.get("SELECT * FROM customers WHERE title = ?", [
      title,
    ]);
    if (existing) {
      return res.status(400).send("❌ This title already exists!");
    }

    // Insert new record
    await db.run("INSERT INTO customers (title, image) VALUES (?, ?)", [
      title,
      imagePath,
    ]);

    // Send to Telegram
    const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`;
    await axios.post(telegramUrl, {
      chat_id: TELEGRAM_CHAT_ID,
      caption: `📌 New Upload\nTitle: ${title}`,
      photo: `https://yourdomain.com${imagePath}`, // Change to your deployed domain
    });

    res.send("✅ Upload successful & sent to Telegram!");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
