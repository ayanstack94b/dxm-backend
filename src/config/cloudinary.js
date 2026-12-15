import { v2 as cloudinary } from "cloudinary";
import env from "./env.js";


// console.log("Cloudinary configuration check:", {
//   cloudName: Boolean(env.cloudinaryCloudName),
//   apiKey: Boolean(env.cloudinaryApiKey),
//   apiSecret: Boolean(env.cloudinaryApiSecret),
// });

cloudinary.config({
  cloud_name: env.cloudinaryCloudName,
  api_key: env.cloudinaryApiKey,
  api_secret: env.cloudinaryApiSecret,
});

export default cloudinary;
