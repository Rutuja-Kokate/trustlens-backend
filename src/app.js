import express from "express";
import cors from "cors";
import analyzeRoutes from "./routes/analyze.route.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "TrustLens API running" });
});

app.use("/api/analyze", analyzeRoutes);

app.use(errorHandler);

export default app;
