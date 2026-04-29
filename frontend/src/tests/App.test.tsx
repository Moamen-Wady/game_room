import { test, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";

test("renders dashboard heading", () => {
  render(<App />);
  expect(screen.getByText(/Select Location/i)).toBeTruthy();
});
