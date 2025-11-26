"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
      } else {
        setSuccess(true);
        document.cookie = 'admin_auth=true; path=/; SameSite=Strict; Secure; Max-Age=86400'; // Cookie persists for 1 day
        router.push('/admin');
      }
    } catch (err) {
      setError('Network error');
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center h-full">
      <h1 className="text-lg font-bold mb-4">Login</h1>
      <form className="flex flex-col gap-3 w-full max-w-xs" onSubmit={handleSubmit}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="rounded p-2 bg-[#23232a] text-gray-200 border border-gray-700 text-sm"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="rounded p-2 bg-[#23232a] text-gray-200 border border-gray-700 text-sm"
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded p-2 bg-blue-700 text-white hover:bg-blue-800 disabled:bg-gray-700 text-sm"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
        {error && <div className="text-red-500 text-xs">{error}</div>}
        {success && <div className="text-green-500 text-xs">Login successful!</div>}
      </form>
    </div>
  );
}