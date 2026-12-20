import React, { createContext, useContext, useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client'
import type { Profile, UserRole } from '@/types'
import {
  clearDemoSession,
  loadDemoDb,
  loadDemoSession,
  saveDemoSession,
} from '@/services/demoStore'

interface AuthContextValue {
  user: Profile | null
  isLoading: boolean
  isConfigured: boolean
  authError: string | null
  signIn: (email: string, password: string) => Promise<{ error?: string; role?: UserRole }>
  signInWithGoogle: () => Promise<{ error?: string }>
  signUp: (fullName: string, email: string, password: string) => Promise<{ error?: string; needsVerification?: boolean }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error?: string }>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const loadSupabaseProfile = async (userId: string): Promise<Profile | null> => {
    if (!supabase) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (error || !data) return null
    return data as Profile
  }

  useEffect(() => {
    let active = true

    if (!isSupabaseConfigured || !supabase) {
      try {
        setUser(loadDemoSession())
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : 'Could not restore the demo session.')
      }
      setIsLoading(false)
      return
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return
      if (session?.user) {
        const profile = await loadSupabaseProfile(session.user.id)
        if (active) setUser(profile?.is_active ? profile : null)
      }
      if (active) setIsLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await loadSupabaseProfile(session.user.id)
        if (active) setUser(profile?.is_active ? profile : null)
      } else {
        if (active) setUser(null)
      }
      if (active) setIsLoading(false)
    })

    // Handle native Android OAuth deep link callback (app.studyvault.notes://login-callback)
    let appUrlListener: { remove: () => Promise<void> } | null = null
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appUrlOpen', async ({ url }) => {
        if (!supabase || !url.startsWith('app.studyvault.notes://login-callback')) return
        const hashIndex = url.indexOf('#')
        const queryIndex = url.indexOf('?')
        if (hashIndex !== -1) {
          const params = new URLSearchParams(url.slice(hashIndex + 1))
          const access_token = params.get('access_token')
          const refresh_token = params.get('refresh_token')
          if (access_token && refresh_token) {
            await supabase.auth.setSession({ access_token, refresh_token })
            return
          }
        }
        if (queryIndex !== -1) {
          const end = hashIndex !== -1 ? hashIndex : url.length
          const params = new URLSearchParams(url.slice(queryIndex + 1, end))
          const code = params.get('code')
          if (code) {
            await supabase.auth.exchangeCodeForSession(code)
          }
        }
      }).then((listener) => {
        appUrlListener = listener
      })
    }

    return () => {
      active = false
      subscription.subscription.unsubscribe()
      if (appUrlListener) {
        void appUrlListener.remove()
      }
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      if (password.length < 6) return { error: 'Password must be at least 6 characters.' }
      try {
        const profile = loadDemoDb().profiles.find(
          (item) => item.email.toLowerCase() === email.trim().toLowerCase() && item.is_active
        )
        if (!profile) return { error: 'Invalid demo email or the account is disabled.' }
        saveDemoSession(profile.id)
        setUser(profile)
        setAuthError(null)
        return { role: profile.role }
      } catch (error) {
        return { error: error instanceof Error ? error.message : 'Could not sign in to demo mode.' }
      }
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    if (!data.user) return { error: 'Unable to sign in.' }

    const profile = await loadSupabaseProfile(data.user.id)
    if (!profile) return { error: 'User profile could not be loaded. Make sure you ran 001_initial_schema.sql.' }
    if (!profile.is_active) {
      await supabase.auth.signOut()
      return { error: 'Your account has been disabled by an administrator.' }
    }
    setUser(profile)
    setAuthError(null)
    return { role: profile.role }
  }

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase is not configured. Check your .env file.' }
    }
    const redirectTo = Capacitor.isNativePlatform()
      ? 'app.studyvault.notes://login-callback'
      : `${window.location.origin}/student/subjects`

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })
    if (error) return { error: error.message }
    return {}
  }

  const signUp = async (fullName: string, email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Registration is unavailable in demo mode. Use the demo credentials in the README.' }
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    })
    if (error) return { error: error.message }
    return { needsVerification: Boolean(data.user && !data.session) }
  }

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    } else {
      clearDemoSession()
    }
    setUser(null)
  }

  const resetPassword = async (email: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.' }
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    })
    if (error) return { error: error.message }
    return {}
  }

  const refreshProfile = async () => {
    if (!user || !supabase) return
    const profile = await loadSupabaseProfile(user.id)
    setUser(profile?.is_active ? profile : null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isConfigured: isSupabaseConfigured,
        authError,
        signIn,
        signInWithGoogle,
        signUp,
        signOut,
        resetPassword,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
