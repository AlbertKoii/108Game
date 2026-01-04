 'use client'

export const dynamic = 'force-dynamic'

import React, { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

export default function LoginPage() {
  const router = useRouter()
  const supabase = useMemo(() => {
    try { return createClientComponentClient() } catch { return null }
  }, [])
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    let sendLocalStorage = {
      email : formData.email,
      userAuth : "Host",
      auth_isTure: false
    }
    localStorage.setItem('108Game_UserData' , JSON.stringify(sendLocalStorage));
    
    try {

      if (!supabase) {
        setError('目前未啟用雲端登入，請使用測試帳號登入')
        return
      }
      const { data, error: signInError } = await supabase!.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      
      const checkIfRegistered = await supabase.from('whitelist').select('id')
      .eq('email', formData.email)
      .eq('nowCanUse', true)
      .single();
      if (checkIfRegistered.error) {
        setError('此帳號尚未註冊或開通，請先完成註冊或者聯絡管理員')
        setIsLoading(false)
        return
      }

      if (signInError) throw signInError

      if (data.user) {
        // 登入成功，導向模式選擇頁面
        router.push('/select-mode')
      }
    } catch (err: any) {
      console.error('登入錯誤:', err)
      setError(err.message || '登入失敗，請檢查您的帳號密碼')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      if (!supabase) {
        setError('目前未啟用雲端登入，請使用測試帳號')
        return
      }
      const { error } = await supabase!.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      })
      if (error) throw error
    } catch (err: any) {
      console.error('社交登入錯誤:', err)
      setError('社交登入失敗，請稍後再試')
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
        {/* 返回按鈕 */}
        <div className="mb-6">
          <button 
            onClick={() => window.history.back()}
            className="flex items-center text-orange-600 hover:text-orange-700 transition-colors"
          >
            <span className="mr-2">←</span>
            <span>返回首頁</span>
          </button>
        </div>

        {/* 登入卡片 */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          {/* 標題 */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-orange-400 to-red-400 rounded-2xl flex items-center justify-center">
              <span className="text-2xl font-bold text-white">108</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              歡迎回來！
            </h1>
            <p className="text-gray-600 text-sm">
              登入您的帳號開始破冰
            </p>
          </div>

          {/* 錯誤訊息 */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* 登入表單 */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                電子信箱
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200"
                placeholder="輸入您的電子信箱"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密碼
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all duration-200"
                placeholder="輸入您的密碼"
              />
            </div>

            {/* 忘記密碼 */}
            {/* <div className="text-right">
              <button
                type="button"
                className="text-sm text-orange-600 hover:text-orange-700 transition-colors"
              >
                忘記密碼？
              </button>
            </div> */}

            {/* 登入按鈕 */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  登入中...
                </div>
              ) : (
                '登入'
              )}
            </button>
          </form>

          {/* 分隔線 */}
          <div className="my-6 flex items-center">
            <div className="flex-1 border-t border-gray-200"></div>
            <span className="px-4 text-sm text-gray-500">或</span>
            <div className="flex-1 border-t border-gray-200"></div>
          </div>

          {/* 註冊連結 */}
          <div className="text-center mt-6">
            <span className="text-sm text-gray-600">
              還沒有帳號？ 
              <button 
                onClick={() => window.location.href = '/register'}
                className="text-orange-600 hover:text-orange-700 font-medium ml-1"
              >
                立即註冊
              </button>
            </span>
          </div>
        </div>

        {/* 底部說明 */}
        <div className="text-center mt-6">
          <p className="text-xs text-gray-500">
            登入即表示您同意我們的
            <span className="text-orange-600 hover:underline cursor-pointer mx-1">服務條款</span>
            和
            <span className="text-orange-600 hover:underline cursor-pointer ml-1">隱私政策</span>
          </p>
        </div>
      </div>
    </div>
  )
}
