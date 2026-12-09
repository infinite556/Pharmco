import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/connectDB.js";
import { authRouter } from "./routers/authRouter.js";
import productRouter from "./routers/productRouter.js";
import categoryRouter from "./routers/categoryRouter.js";
import mediaRouter from "./routers/mediaRouter.js";
import brandRouter from "./routers/brandRouter.js";

import { validateAuthConfig } from "./services/authServices.js";
import { startEmailWorker } from "./services/emailQueue.js";
import { validateEmailQueueConfig } from "./services/emailQueue.js";
import { validateEmailConfig } from "./services/emailService.js";

dotenv.config();
validateAuthConfig();
validateEmailQueueConfig();
validateEmailConfig();
await connectDB();
startEmailWorker();

const app = express();
app.use(express.json({ limit: "10kb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("Referrer-Policy", "no-referrer");
  next();
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1", categoryRouter);
app.use("/api/v1", brandRouter);
app.use("/api/v1", productRouter);
app.use("/api/v1/media", mediaRouter);

// NotFound route handler.
app.use((req, res) => {
  res.status(404).json({ status: "fail", message: "Route not found." });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: err.status || "error",
    message:
      process.env.NODE_ENV === "production" && statusCode >= 500
        ? "Internal Server Error"
        : err.message,
  });
});
app.listen(process.env.PORT || 4000, () => {
  console.log(`Server is running on port ${process.env.PORT || 4000}`);
});

export default app;
