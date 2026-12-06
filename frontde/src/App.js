import "./App.css";
import { Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home";
import AddEmployee from "./pages/AddEmployee";
import Login from "./pages/Login";

function App() {
  return (
    <div className="App">
      <h1>test app</h1>

      <nav
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "15px",
          padding: "12px",
        }}
      >
        <Link to="/">Home</Link>
        <Link to="/login">Login</Link>
        <Link to="/add-employee">Add Employee</Link>
      </nav>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/add-employee" element={<AddEmployee />} />
      </Routes>
    </div>
  );
}

export default App;
