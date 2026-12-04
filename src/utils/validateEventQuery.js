// Validate pagination and search query parameters
const validateEventQuery = (query) => {
  const { page = "1", limit = "10", search } = query;

  // Validate page
  const currentPage = Number(page);

  if (!Number.isInteger(currentPage) || currentPage < 1) {
    const error = new Error("Page must be a positive integer.");
    error.statusCode = 400;
    throw error;
  }

  // Validate limit
  const pageLimit = Number(limit);

  if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 100) {
    const error = new Error("Limit must be between 1 and 100.");
    error.statusCode = 400;
    throw error;
  }

  // Validate search
  if (search !== undefined && typeof search !== "string") {
    const error = new Error("Search must be a string.");
    error.statusCode = 400;
    throw error;
  }

  const searchTerm = search?.trim() || "";

  if (searchTerm.length > 100) {
    const error = new Error("Search cannot exceed 100 characters.");
    error.statusCode = 400;
    throw error;
  }

  return {
    currentPage,
    pageLimit,
    searchTerm,
  };
};

export default validateEventQuery;
