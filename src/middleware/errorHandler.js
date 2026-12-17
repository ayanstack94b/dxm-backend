const errorHandler = (err, req, res, _next) => {
  console.error(err);

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";

    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
    });
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  // Multer upload errors
  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "Image size must not exceed 5 MB.",
      });
    }

   if (err.code === "LIMIT_FILE_COUNT") {
     return res.status(400).json({
       success: false,
       message: "You can upload a maximum of 15 photographs at a time.",
     });
   }

    return res.status(400).json({
      success: false,
      message: "Image upload failed. Please check the selected file.",
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  const message =
    statusCode === 500 ? "Internal Server Error" : err.message || "Something went wrong.";

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorHandler;
