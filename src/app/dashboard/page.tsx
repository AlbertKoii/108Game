import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

// A simple component to display a "Sign Out" button
async function SignOut() {
    const supabase = createServerComponentClient({ cookies });
    const { data: { user } } = await supabase.auth.getUser();

    return (
        <div className="absolute top-4 right-4">
            <div className="text-sm text-gray-600 mb-2">Logged in as: {user?.email}</div>
            <form action="/auth/sign-out" method="post">
                <button type="submit" className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg">
                    Sign Out
                </button>
            </form>
        </div>
    );
}


export default async function Dashboard() {
  const supabase = createServerComponentClient({ cookies })

  const { data: { user } } = await supabase.auth.getUser()

  // If the user is not logged in, redirect them to the login page
  if (!user) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex flex-col items-center justify-center p-4">
        <SignOut />
        <div className="w-full max-w-md text-center">
            <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-orange-400 to-red-400 rounded-2xl flex items-center justify-center">
                <span className="text-3xl font-bold text-white">108</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome, {user.user_metadata.username || user.email}!</h1>
            <p className="text-gray-600 mb-8">You're all set. Ready to break the ice?</p>
            
            <Link href="/select-mode">
                <button className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-4 px-8 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
                🚀 Create a New Game Room
                </button>
            </Link>

            <div className="mt-8 text-sm text-gray-500">
                <p>You can manage your account or view past games here (coming soon).</p>
            </div>
        </div>
    </div>
  )
}
