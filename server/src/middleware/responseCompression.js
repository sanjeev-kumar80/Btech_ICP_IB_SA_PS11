import compression from "compression";

export const responseCompression = compression({
  threshold: 1_024,
  filter(req, res) {
    if (req.headers["x-no-compression"]) return false;
    return compression.filter(req, res);
  },
});
