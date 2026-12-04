import readline from "node:readline";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import env from "../src/config/env.js";
import Admin from "../src/models/Admin.js";

const ask = (question) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });

const askPassword = () =>
  new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    stdout.write("Admin password: ");

    stdin.resume();
    stdin.setRawMode(true);

    let password = "";

    const onData = (key) => {
      const char = key.toString();

      if (char === "\u0003") {
        stdout.write("\n");
        process.exit(1);
      }

      if (char === "\r" || char === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(password);
        return;
      }

      if (char === "\u007f") {
        password = password.slice(0, -1);
        return;
      }

      password += char;
    };

    stdin.on("data", onData);
  });

const createAdmin = async () => {
  try {
    await mongoose.connect(env.mongodbUri);

    console.log("\nDXM Admin Account Setup\n");

    const name = await ask("Admin name: ");
    const email = (await ask("Admin email: ")).toLowerCase();

    const existingAdmin = await Admin.findOne({ email });

    if (existingAdmin) {
      throw new Error("An admin account with this email already exists.");
    }

    const password = await askPassword();

    if (password.length < 12) {
      throw new Error("Password must contain at least 12 characters.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await Admin.create({
      name,
      email,
      password: passwordHash,
    });

    console.log(`\nAdmin account created for ${email}.`);
  } catch (error) {
    console.error("\nAdmin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
