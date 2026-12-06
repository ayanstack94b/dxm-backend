import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

const allowedMimeTypes = ["image/jpeg", "image/png"];

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      const error = new Error("Only JPG, JPEG and PNG images are allowed.");
      error.statusCode = 400;

      return callback(error);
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
      const error = new Error("Invalid image. Please upload a JPG, JPEG or PNG file.");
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
