import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { SessionGate, RequireAuth } from "./RouteGuards";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => mockAuth(),
}));

let mockAuth: () => { user: any; loading: boolean };

const renderWithRouter = (ui: React.ReactNode, initial = "/private") =>
  render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/private" element={ui} />
        <Route path="/auth" element={<div>Auth Page</div>} />
      </Routes>
    </MemoryRouter>
  );

describe("SessionGate", () => {
  it("shows loader while session is hydrating", () => {
    mockAuth = () => ({ user: null, loading: true });
    renderWithRouter(
      <SessionGate>
        <div>App Content</div>
      </SessionGate>
    );
    expect(screen.queryByText("App Content")).not.toBeInTheDocument();
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("renders children once session is hydrated", () => {
    mockAuth = () => ({ user: null, loading: false });
    renderWithRouter(
      <SessionGate>
        <div>App Content</div>
      </SessionGate>
    );
    expect(screen.getByText("App Content")).toBeInTheDocument();
  });
});

describe("RequireAuth", () => {
  it("shows loader while session is hydrating", () => {
    mockAuth = () => ({ user: null, loading: true });
    renderWithRouter(
      <RequireAuth>
        <div>Private Content</div>
      </RequireAuth>
    );
    expect(screen.queryByText("Private Content")).not.toBeInTheDocument();
    expect(screen.queryByText("Auth Page")).not.toBeInTheDocument();
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("redirects to /auth when unauthenticated", () => {
    mockAuth = () => ({ user: null, loading: false });
    renderWithRouter(
      <RequireAuth>
        <div>Private Content</div>
      </RequireAuth>
    );
    expect(screen.getByText("Auth Page")).toBeInTheDocument();
    expect(screen.queryByText("Private Content")).not.toBeInTheDocument();
  });

  it("renders children when authenticated", () => {
    mockAuth = () => ({ user: { id: "u1" }, loading: false });
    renderWithRouter(
      <RequireAuth>
        <div>Private Content</div>
      </RequireAuth>
    );
    expect(screen.getByText("Private Content")).toBeInTheDocument();
  });
});
