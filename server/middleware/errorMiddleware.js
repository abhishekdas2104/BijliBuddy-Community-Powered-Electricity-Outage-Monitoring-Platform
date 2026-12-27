function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  console.error(err.message);

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid record identifier format.' });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({ message: messages.join('. ') });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'A record with this value already exists.' });
  }

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Uploaded image must be smaller than 5 MB.' });
    }
    return res.status(400).json({ message: err.message });
  }

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'Internal server error. Please try again later.' : err.message;
  return res.status(statusCode).json({ message });
}

module.exports = { notFoundHandler, errorHandler };
