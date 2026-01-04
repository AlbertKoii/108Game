'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import Link from 'next/link'

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClientComponentClient()
  
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(false)
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.')
      setIsLoading(false)
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      setIsLoading(false)
      return
    }
    
    try {

      const { error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            username: formData.username.trim(),
          },
          emailRedirectTo: `https://icebreaker-108.vercel.app/auth/callback`
        }
      })

      if (signUpError) throw signUpError

      setSuccess(true) // Show the success message
      
    } catch (err: any) {
      console.error('Registration Error:', err)
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6">
            <Link href="/" className="flex items-center text-orange-600 hover:text-orange-700">
                <span>←</span><span>Back to Home</span>
            </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-orange-400 to-red-400 rounded-2xl flex items-center justify-center">
              <span className="text-2xl font-bold text-white">108</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800">
              {success ? 'Check Your Email' : 'Join Icebreaker 108'}
            </h1>
            <p className="text-gray-600 text-sm">
                {success ? `We've sent a verification link to ${formData.email}` : 'Create your account to start playing.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          {success ? (
            <div className='text-center'>
                <div className='text-5xl mb-4'>📧</div>
                <p className='text-gray-700'>Please click the link in the email we just sent you to complete your registration. You can close this tab.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
                <input
                  type="text" name="username" value={formData.username}
                  onChange={handleInputChange} required minLength={3} maxLength={20}
                  className="w-full px-4 py-3 border-2 rounded-xl"
                  placeholder="Your username"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email" name="email" value={formData.email}
                  onChange={handleInputChange} required
                  className="w-full px-4 py-3 border-2 rounded-xl"
                  placeholder="Your email address"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
                <input
                  type="password" name="password" value={formData.password}
                  onChange={handleInputChange} required minLength={8}
                  className="w-full px-4 py-3 border-2 rounded-xl"
                  placeholder="Create a password"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
                <input
                  type="password" name="confirmPassword" value={formData.confirmPassword}
                  onChange={handleInputChange} required
                  className="w-full px-4 py-3 border-2 rounded-xl"
                  placeholder="Confirm your password"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-3 rounded-xl disabled:opacity-50"
              >
                {isLoading ? 'Registering...' : 'Create Account'}
              </button>
            </form>
          )}

            <div className="text-center mt-6">
                <span className="text-sm text-gray-600">
                    Already have an account? 
                    <Link href="/login" className="text-orange-600 font-medium ml-1">
                    Sign In
                    </Link>
                </span>
            </div>
        </div>
      </div>
    </div>
  )
}
