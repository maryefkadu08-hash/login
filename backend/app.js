const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  try {
    require("dotenv").config({ path: filePath, quiet: true });
    return;
  } catch (err) {
    if (err.code !== "MODULE_NOT_FOUND") throw err;
  }

  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(filePath);
    return;
  }

  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, ".env"));
loadEnvFile(path.resolve(__dirname, "..", ".env"));

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

const AUTH_COOKIE_NAME = "auth_token";
const jwtSecret = (process.env.JWT_SECRET || "").trim();
if (!jwtSecret) {
  throw new Error(
    "Missing required environment variable: JWT_SECRET must be set.",
  );
}

const sessionTtlSeconds = process.env.JWT_EXPIRES_IN_SECONDS
  ? Number(process.env.JWT_EXPIRES_IN_SECONDS)
  : 8 * 60 * 60;
if (!Number.isInteger(sessionTtlSeconds) || sessionTtlSeconds <= 0) {
  throw new Error(
    `Invalid JWT_EXPIRES_IN_SECONDS value: ${process.env.JWT_EXPIRES_IN_SECONDS}`,
  );
}

const isCookieSecure = process.env.COOKIE_SECURE
  ? process.env.COOKIE_SECURE === "true"
  : process.env.NODE_ENV === "production";

function getAuthCookieOptions(maxAgeMs) {
  const options = {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure,
    path: "/",
  };
  if (typeof maxAgeMs === "number") {
    options.maxAge = maxAgeMs;
  }
  return options;
}

function signJwt(payload, secret, expiresInSeconds) {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }),
  ).toString("base64url");
  const signingInput = `${header}.${body}`;
  const signature = crypto
    .createHmac("sha256", secret)
    .update(signingInput)
    .digest("base64url");
  return `${signingInput}.${signature}`;
}

function verifyJwt(token, secret) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) return null;

  try {
    const header = JSON.parse(
      Buffer.from(headerB64, "base64url").toString("utf8"),
    );
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;

    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest();
    const actualSig = Buffer.from(signatureB64, "base64url");
    if (expectedSig.length !== actualSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, actualSig)) return null;

    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    );
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= now) return null;

    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (typeof cookieHeader !== "string" || !cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!name) continue;
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

function requireAuth(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[AUTH_COOKIE_NAME];
  const payload = verifyJwt(token, jwtSecret);

  if (!payload || !payload.sub) {
    return res.status(401).json({
      status: "error",
      message: "Authentication required",
    });
  }

  req.user = {
    id: payload.sub,
    first_name: payload.first_name,
    last_name: payload.last_name,
    email: payload.email,
  };
  return next();
}

function hashPassword(password) {
  if (typeof password !== "string" || password.length === 0) {
    throw new TypeError("Password must be a non-empty string");
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedValue) {
  if (
    typeof password !== "string" ||
    password.length === 0 ||
    typeof storedValue !== "string"
  ) {
    return false;
  }

  const parts = storedValue.split(":");
  if (parts.length !== 2) return false;

  const [salt, savedHash] = parts;
  if (!salt || !savedHash || !/^[0-9a-f]+$/i.test(savedHash)) {
    return false;
  }

  const savedBuf = Buffer.from(savedHash, "hex");
  if (savedBuf.length !== 64) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    if (derived.length !== savedBuf.length) return false;
    return crypto.timingSafeEqual(derived, savedBuf);
  } catch {
    return false;
  }
}

const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3307;
if (!Number.isInteger(dbPort) || dbPort <= 0 || dbPort > 65535) {
  throw new Error(`Invalid DB_PORT value: ${process.env.DB_PORT}`);
}

const dbConfig = {
  host: (process.env.DB_HOST || "").trim() || "127.0.0.1",
  user: (process.env.DB_USER || "").trim(),
  password: process.env.DB_PASSWORD ?? "",
  database: (process.env.DB_NAME || "").trim(),
  port: dbPort,
};

if (!dbConfig.user || !dbConfig.database) {
  throw new Error(
    "Missing required MySQL environment variables: DB_USER and DB_NAME must be set.",
  );
}

const db = mysql.createConnection(dbConfig);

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

app.post("/add-employ", requireAuth, (req, res) => {
  const { first_name, last_name, email, password } = req.body || {};
  const normalizedFirstName =
    typeof first_name === "string" ? first_name.trim() : "";
  const normalizedLastName =
    typeof last_name === "string" ? last_name.trim() : "";
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (
    !normalizedFirstName ||
    !normalizedLastName ||
    !normalizedEmail ||
    typeof password !== "string" ||
    password.length === 0
  ) {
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
    [normalizedFirstName, normalizedLastName, normalizedEmail, hashedPassword],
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
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (
    !normalizedEmail ||
    typeof password !== "string" ||
    password.length === 0
  ) {
    return res.status(400).json({
      status: "error",
      message: "Email and password are required",
    });
  }

  const sql = "SELECT * FROM employ_test WHERE email = ?";

  db.query(sql, [normalizedEmail], (err, results) => {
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
    const employee = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
    };

    const token = signJwt(
      {
        sub: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
      },
      jwtSecret,
      sessionTtlSeconds,
    );

    res.cookie(
      AUTH_COOKIE_NAME,
      token,
      getAuthCookieOptions(sessionTtlSeconds * 1000),
    );

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      employee,
    });
  });
});

app.post("/logout", (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  return res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
});

app.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({
    status: "success",
    employee: req.user,
  });
});

app.post("/intake", requireAuth, (req, res) => {
  const fullName = (req.body.full_name || "").trim();
  const phone = (req.body.phone || "").trim();
  const plateNo = (req.body.plate_no || "").trim().toUpperCase();
  const makeModel = (req.body.make_model || "").trim();
  const year = req.body.year ? Number(req.body.year) : null;
  const serviceTitle = (req.body.service_title || "").trim();
  const bayNo = req.body.bay_no ? Number(req.body.bay_no) : null;
  const estimatedCost = Number(req.body.estimated_cost) || 0;

  if (!fullName || !phone || !plateNo || !makeModel || !serviceTitle) {
    return res.status(400).json({
      status: "error",
      message: "ስም፣ ስልክ፣ ታርጋ፣ ሞዴል እና የሚሰራው ስራ መሞላት አለባቸው።",
    });
  }

  // 1) ስልኩ ቀድሞ ካለ ያንኑ customer ውሰድ፤ ከሌለ አዲስ ፍጠር
  const customerSql = `
    INSERT INTO customers (full_name, phone)
    VALUES (?, ?)
    ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), full_name = VALUES(full_name)
  `;

  db.query(customerSql, [fullName, phone], (err, custResult) => {
    if (err) {
      console.error("customer insert error:", err.message);
      return res
        .status(500)
        .json({ status: "error", message: "ደንበኛ ማስገባት አልተቻለም።" });
    }

    const customerId = custResult.insertId;

    // 2) ታርጋው ቀድሞ ካለ ያንኑ vehicle ውሰድ፤ ከሌለ አዲስ ፍጠር
    const vehicleSql = `
      INSERT INTO vehicles (customer_id, plate_no, make_model, year)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), make_model = VALUES(make_model)
    `;

    db.query(
      vehicleSql,
      [customerId, plateNo, makeModel, year],
      (err2, vehResult) => {
        if (err2) {
          console.error("vehicle insert error:", err2.message);
          return res
            .status(500)
            .json({ status: "error", message: "መኪና ማስገባት አልተቻለም።" });
        }

        const vehicleId = vehResult.insertId;

        // 3) የዛሬውን የጥገና ስራ ፍጠር
        const orderSql = `
        INSERT INTO repair_orders (vehicle_id, bay_no, service_title, estimated_cost)
        VALUES (?, ?, ?, ?)
      `;

        db.query(
          orderSql,
          [vehicleId, bayNo, serviceTitle, estimatedCost],
          (err3, orderResult) => {
            if (err3) {
              console.error("order insert error:", err3.message);
              return res
                .status(500)
                .json({ status: "error", message: "የጥገና ስራ ማስገባት አልተቻለም።" });
            }

            return res.status(201).json({
              status: "success",
              message: "ደንበኛ፣ መኪና እና የጥገና ስራ ተመዝግበዋል።",
              order_id: orderResult.insertId,
            });
          },
        );
      },
    );
  });
});

const ALLOWED_STATUSES = [
  "pending",
  "in_progress",
  "waiting_parts",
  "ready",
  "delivered",
];

app.get("/dashboard", requireAuth, (req, res) => {
  const ordersSql = `
    SELECT
      r.id,
      r.bay_no,
      r.service_title,
      r.status,
      r.estimated_cost,
      r.created_at,
      c.full_name AS customer_name,
      c.phone AS customer_phone,
      v.plate_no,
      v.make_model,
      v.year,
      e.first_name AS mechanic_first_name,
      e.last_name AS mechanic_last_name
    FROM repair_orders r
    JOIN vehicles v ON v.id = r.vehicle_id
    JOIN customers c ON c.id = v.customer_id
    LEFT JOIN employ_test e ON e.id = r.employee_id
    ORDER BY r.id DESC
  `;

  const summarySql = `
    SELECT
      COUNT(*) AS total_orders,
      SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_count,
      SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready_count,
      COALESCE(SUM(estimated_cost), 0) AS total_estimated_cost
    FROM repair_orders
  `;

  db.query(ordersSql, (err, orders) => {
    if (err) {
      console.error("Dashboard orders query error:", err.message);
      return res.status(500).json({
        status: "error",
        message: "Dashboard የስራ ዝርዝር ማምጣት አልተቻለም።",
      });
    }

    db.query(summarySql, (err2, summaryRows) => {
      if (err2) {
        console.error("Dashboard summary query error:", err2.message);
        return res.status(500).json({
          status: "error",
          message: "Dashboard ማጠቃለያ ማምጣት አልተቻለም።",
        });
      }

      return res.status(200).json({
        status: "success",
        summary: summaryRows[0] || {
          total_orders: 0,
          in_progress_count: 0,
          ready_count: 0,
          total_estimated_cost: 0,
        },
        orders,
      });
    });
  });
});

app.patch("/repair-orders/:id/status", requireAuth, (req, res) => {
  const orderId = Number(req.params.id);
  const nextStatus = (req.body.status || "").trim();

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({
      status: "error",
      message: "ትክክለኛ የ order ID አይደለም።",
    });
  }

  if (!ALLOWED_STATUSES.includes(nextStatus)) {
    return res.status(400).json({
      status: "error",
      message: "ያልተፈቀደ status ነው።",
    });
  }

  const sql = "UPDATE repair_orders SET status = ? WHERE id = ?";

  db.query(sql, [nextStatus, orderId], (err, result) => {
    if (err) {
      console.error("Status update error:", err.message);
      return res.status(500).json({
        status: "error",
        message: "Status ማዘምን አልተቻለም።",
      });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: "error",
        message: "የጥገና ስራው አልተገኘም።",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Status ተዘምኗል።",
    });
  });
});

const PORT = Number(process.env.PORT) || 5000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
