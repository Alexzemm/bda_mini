"use client";
import React from "react";
export default function ClientFooter() {
  const [year, setYear] = React.useState<number | null>(null);
  React.useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);
  return (
    <footer className="footer p-4 text-center text-sm">
      © {year ?? ''} WigoAI. All rights reserved.
    </footer>
  );
}