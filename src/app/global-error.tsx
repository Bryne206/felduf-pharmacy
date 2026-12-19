"use client";

// Last resort if the root layout itself fails.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
          <p>Please reload the page. Your cart is safe.</p>
          <button onClick={() => (reset ? reset() : window.location.reload())} style={{ padding: "10px 18px", borderRadius: 999, border: 0, background: "#1F6AD2", color: "#fff" }}>
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
