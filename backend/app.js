const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
app.use(express.json());
app.use(cors());

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedValue) {
  const [salt, savedHash] = storedValue.split(":");
  if (!salt || !savedHash) return false;

  const derived = crypto.scryptSync(password, salt, 64);
  const savedBuf = Buffer.from(savedHash, "hex");
  if (derived.length !== savedBuf.length) return false;

  return crypto.timingSafeEqual(derived, savedBuf);
}

const db = mysql.createConnection({
  host: "127.0.0.1",
  user: "demoapp",
  password: "mar@7589",
  database: "demoapp",
  port: 3307,
});

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err.message);
    return;
  }
  console.log("MySQL connected successfully!");
});

app.get("/", (req, res) => {
  res.send("Welcome to Abe's Garage Management System!");
});

app.post("/add-employ", (req, res) => {
  const { first_name, last_name, email, password } = req.body || {};

  if (!first_name || !last_name || !email || !password) {
    return res.status(400).json({
      status: "error",
      message: "first_name, last_name, email, and password are required.",
    });
  }

  const hashedPassword = hashPassword(password);
  const sql =
    "INSERT INTO employ_test (first_name, last_name, email, password) VALUES (?, ?, ?, ?)";

  db.query(
    sql,
    [first_name, last_name, email, hashedPassword],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({
            status: "error",
            message: "ይህ email ቀድሞ ተመዝግቧል።",
          });
        }

        console.error("Error inserting employ:", err.message);
        return res.status(500).json({
          status: "error",
          message: "Failed to add employ",
          error: err.message,
        });
      }

      res.status(201).json({
        status: "success",
        message: "Employee added successfully!",
        id: result.insertId,
      });
    },
  );
});

app.post("/login", (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      status: "error",
      message: "Email and password are required",
    });
  }

  const sql = "SELECT * FROM employ_test WHERE email = ?";

  db.query(sql, [email], (err, results) => {
    if (err) {
      console.error("Login query error:", err.message);
      return res.status(500).json({
        status: "error",
        message: "Database error during login",
      });
    }

    if (
      results.length === 0 ||
      !verifyPassword(password, results[0].password)
    ) {
      return res.status(401).json({
        status: "fail",
        message: "Invalid email or password",
      });
    }

    const user = results[0];
    return res.status(200).json({
      status: "success",
      message: "Login successful",
      employee: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
      },
    });
  });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
