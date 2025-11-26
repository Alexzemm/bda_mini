"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminPage() {
	const router = useRouter();
	const [isAuthenticated, setIsAuthenticated] = useState(false);
	const [file, setFile] = useState<File | null>(null);
	const [uploading, setUploading] = useState(false);
	const [uploadMessage, setUploadMessage] = useState("");
	const [files, setFiles] = useState<string[]>([]);
	const [loadingFiles, setLoadingFiles] = useState(false);
	const [filesError, setFilesError] = useState<string | null>(null);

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

	const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		setFile(event.target.files?.[0] || null);
	};

	const handleUpload = async () => {
		if (!file) {
			setUploadMessage("Please select a file to upload.");
			return;
		}

		setUploading(true);
		setUploadMessage("");

		const formData = new FormData();
		formData.append("file", file);

		try {
			const response = await fetch("/api/upload", {
				method: "POST",
				body: formData,
			});

			const result = await response.json();
			if (response.ok) {
				setUploadMessage("File uploaded successfully!");
			} else {
				setUploadMessage(result.error || "File upload failed.");
			}
		} catch (error) {
			setUploadMessage("An error occurred during file upload.");
		}

		setUploading(false);
	};

	const handleViewDocuments = () => {
		router.push("/manage");
	};

	if (!isAuthenticated) {
		return null; // Render nothing while redirecting
	}

	return (
		<div className="flex flex-col items-center justify-center h-full p-8">
			<h1 className="text-2xl font-bold mb-4">Admin Dashboard</h1>
			<p className="mb-6 text-gray-400">
				Welcome, admin! Here you can manage your application.
			</p>
			<div className="w-full max-w-lg bg-[#23232a] rounded-lg p-6 border border-gray-800">
				<h2 className="text-lg font-semibold mb-2">Quick Actions</h2>
				<ul className="list-disc pl-5 text-sm text-gray-300">
					<li>
						<button
							onClick={handleViewDocuments}
							className="px-3 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm"
						>
							View Documents
						</button>
					</li>
				</ul>
			</div>

			<div className="w-full max-w-lg bg-[#23232a] rounded-lg p-6 border border-gray-800 mt-6">
				<h2 className="text-lg font-semibold mb-2">Upload Files</h2>
				<input
					type="file"
					accept=".pdf,.docx,.csv"
					onChange={handleFileChange}
					className="block w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-700 file:text-white hover:file:bg-blue-800"
				/>
				<button
					onClick={handleUpload}
					disabled={uploading}
					className="mt-4 rounded p-2 bg-blue-700 text-white hover:bg-blue-800 disabled:bg-gray-700 text-sm"
				>
					{uploading ? "Uploading..." : "Upload"}
				</button>
				{uploadMessage && (
					<div className="text-sm mt-2 text-gray-300">{uploadMessage}</div>
				)}
			</div>
		</div>
	);
}
