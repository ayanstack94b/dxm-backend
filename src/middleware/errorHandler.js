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
