import { format } from "date-fns";

// Simple color mapping if chalk isn't installed, but let's assume we can use simple ANSI codes or just console.log colors
// To keep it dependency-light without adding chalk if not in package.json yet, using simple codes:
const colors = {
  reset: "\x1b[0m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
};

type LogLevel = "info" | "warn" | "error" | "success" | "debug";

export const logger = (level: LogLevel, message: string, meta?: any) => {
  const timestamp = format(new Date(), "yyyy-MM-dd HH:mm:ss");
  let color = colors.reset;
  let prefix = "INFO";

  switch (level) {
    case "error":
      color = colors.red;
      prefix = "ERROR";
      break;
    case "warn":
      color = colors.yellow;
      prefix = "WARN";
      break;
    case "success":
      color = colors.green;
      prefix = "SUCCESS";
      break;
    case "debug":
      color = colors.magenta;
      prefix = "DEBUG";
      break;
    default:
      color = colors.cyan;
      prefix = "INFO";
  }

  console.log(
    `${color}[${timestamp}] ${prefix}:${colors.reset} ${message}`,
    meta ? meta : "",
  );
};

export default logger;
