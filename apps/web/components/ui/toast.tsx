"use client";

export function Toast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      className="card"
      style={{
        position: "fixed",
        right: 20,
        bottom: 20,
        zIndex: 50,
        maxWidth: 360,
        boxShadow: "var(--shadow)"
      }}
      role="status"
    >
      {message}
    </div>
  );
}
