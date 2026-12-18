class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
const body = (status, code, message, details) => ({
  code, // also top level: some clients/tests read body.code
  error: { status, code, message, ...(details ? { details } : {}) },
});
module.exports = { ApiError, body };
