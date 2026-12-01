import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.js";
import v1Router from "./routes/v1/index.js";

const app = express();

// Security middleware
app.use(helmet());

// CORS
app.use(cors());

// HTTP request logging
app.use(morgan("dev"));

// Parse JSON requests
app.use(express.json());

// Health check endpoint
// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "DXM India API is running",
//   });
// });

app.use("/api/v1", v1Router);
app.use(notFound);
app.use(errorHandler);

// Centralized error handler
app.use(errorHandler);

export default app;
