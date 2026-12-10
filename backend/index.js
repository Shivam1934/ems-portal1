import express from "express";

const app = express();

const PORT = 5000;

// Middleware to read JSON request bodies
app.use(express.json());

// First API route
app.get("/", (req, res) => {
  res.send("Welcome to my MERN backend!");
});

// Another API route
app.get("/api/employees", (req, res) => {
  const employees = [
    {
      id: 1,
      name: "Rahul",
      role: "Frontend Developer"
    },
    {
      id: 2,
      name: "Priya",
      role: "Backend Developer"
    }
  ];

  res.status(200).json({
    success: true,
    message: "Employees fetched successfully",
    data: employees
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});