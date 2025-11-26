"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function AdminHeader() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    const isAdminCookie = document.cookie
      .split(';')
      .some(c => c.trim() === 'admin_auth=true');
    setIsAdmin(isAdminCookie);
  }, []);

  return (
    <header className="header shadow p-4 flex items-center justify-between">
      <Link
        href="/"
        className="text-xl font-bold outline-none logo-button"
        style={{ outline: "none", border: "none" }}
      >
        WigoAI
      </Link>
      <div className="header-actions flex items-center gap-3">
        {isAdmin !== null && (
          <Link
            href={isAdmin ? "/admin" : "/login"}
            className="text-m font-bold outline-none logo-button bg-black-900 text-white px-3 py-1 rounded hover:bg-black-700 border border-gray-800"
            style={{ outline: "none", border: "none" }}
          >
            Admin
          </Link>
        )}
      </div>
    </header>
  );
}
