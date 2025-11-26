import User from '@/models/users.mjs';
import dbConnect from '@/config/db.mjs';

export async function POST(req) {
  const body = await req.json();
  const { email, password } = body;
  if (!email || !password) {
    return new Response(JSON.stringify({ error: 'Email and password required' }), { status: 400 });
  }

  await dbConnect();

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });
  }

  // Set cookie in server response
  const headers = new Headers({
    'Set-Cookie': 'admin_auth=true; Path=/; SameSite=Strict; Secure',
    'Content-Type': 'application/json',
  });

  return new Response(JSON.stringify({ success: true }), { status: 200, headers });
}
