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
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",

  // Netlify
  "https://dxm-india.netlify.app",
  "https://dxm-admin.netlify.app",

  // Existing Vercel deployments — temporary
  "https://dxm-frontend.vercel.app",
  "https://dxm-admin.vercel.app",
  "https://dxm-admin-ayanstack94bs-projects.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      console.log("CORS request origin:", origin);
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
  }),
);

// HTTP request logging
app.use(morgan("dev"));

// Parse JSON requests
app.use(express.json({ limit: "1mb" }));

app.use("/api/v1", v1Router);

app.use(notFound);
app.use(errorHandler);

export default app;
