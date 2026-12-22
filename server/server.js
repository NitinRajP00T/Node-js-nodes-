import express from "express";
import dotenv from "dotenv";
import ConnectDB from "./config/db.js";
import routes from "./routes/user.route.js";

dotenv.config();
ConnectDB();

const app = express();
app.use(express.json());
app.use("/", routes);

const port = process.env.PORT || 5000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

