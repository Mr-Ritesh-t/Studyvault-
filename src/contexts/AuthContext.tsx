import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client'
import type { Profile, UserRole } from '@/types'

interface AuthContextValue {
  user: Profile | null
  isLoading: boolean
  isConfigured: boolean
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
      setIsLoading(false)
      return
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return
      if (session?.user) {
        const profile = await loadSupabaseProfile(session.user.id)
        if (active) setUser(profile)
      }
      if (active) setIsLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profile = await loadSupabaseProfile(session.user.id)
        if (active) setUser(profile)
      } else {
        if (active) setUser(null)
      }
      if (active) setIsLoading(false)
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.' }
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
    return { role: profile.role }
  }

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase is not configured. Check your .env file.' }
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/student/dashboard`,
      },
    })
    if (error) return { error: error.message }
    return {}
  }

  const signUp = async (fullName: string, email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.' }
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
    if (profile) setUser(profile)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isConfigured: isSupabaseConfigured,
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
