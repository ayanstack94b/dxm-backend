import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(new Error("Only JPEG, PNG and WebP images are allowed."));
    }

    callback(null, true);
  },
});

const validateImageContent = async (req, res, next) => {
  try {
    if (!req.file) {
      return next();
    }

    const fileType = await fileTypeFromBuffer(req.file.buffer);

    if (!fileType || !allowedMimeTypes.includes(fileType.mime)) {
      const error = new Error("Invalid image file content.");
      error.statusCode = 400;
      throw error;
    }

    next();
  } catch (error) {
    next(error);
  }
};

export { validateImageContent };
export default upload;
