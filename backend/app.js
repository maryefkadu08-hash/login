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

app.post("/intake", (req, res) => {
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

app.get("/dashboard", (req, res) => {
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

app.patch("/repair-orders/:id/status", (req, res) => {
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

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
