"use client";


import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ManagePage() {
  const router = useRouter();
  const [files, setFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Check for admin cookie and redirect if not authenticated
  useEffect(() => {
    const getCookie = (name: string): string | null => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) {
        const cookieValue = parts.pop()?.split(";").shift();
        return cookieValue || null;
      }
      return null;
    };
    const isAdminAuthenticated = getCookie("admin_auth") === "true";
    if (!isAdminAuthenticated) {
      router.push("/login");
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  // Fetch files only if authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchFiles = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/viewDocuments");
        if (!response.ok) throw new Error("Failed to fetch files");
        const data = await response.json();
        setFiles(data.files || []);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchFiles();
  }, [isAuthenticated]);

  const handleDelete = async (filename: string) => {
    if (!window.confirm(`Are you sure you want to delete '${filename}'?`)) return;
    setDeleting(filename);
    setError(null);
    try {
      const response = await fetch("/api/deleteDocument", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });
      if (!response.ok) throw new Error("Failed to delete document");
      // Remove file from state
      setFiles(prev => prev.filter(f => f !== filename));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  if (!isAuthenticated) {
    return null; // Render nothing while redirecting
  }

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <h1 className="text-2xl font-bold mb-4">Manage Documents</h1>
      <p className="mb-6 text-gray-400">Here are all the documents in your knowledge base:</p>
      {loading && <div className="mt-2">Loading...</div>}
      {error && <div className="mt-2 text-red-500">{error}</div>}
      {files.length > 0 ? (
        <ul className="mt-4 w-full max-w-lg bg-[#23232a] rounded-lg p-6 border border-gray-800">
          {files.map((file: string, idx: number) => (
            <li key={idx} className="mb-2 text-gray-200 flex items-center justify-between">
              <span>{file}</span>
              <button
                onClick={() => handleDelete(file)}
                disabled={deleting === file}
                className="ml-4 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-800 text-sm font-semibold"
              >
                {deleting === file ? "Deleting..." : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      ) : !loading && (
        <div className="mt-4 text-gray-400">No documents found.</div>
      )}
    </div>
  );
}
