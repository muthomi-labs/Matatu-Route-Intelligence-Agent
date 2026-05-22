'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { generateContributorId, generateSessionId } from '@/lib/utils'

interface AuthContextValue {
  sessionId: string
  contributorId: string
  ready: boolean
}

const AuthContext = createContext<AuthContextValue>({
  sessionId: '',
  contributorId: '',
  ready: false,
})

export function useAuth() {
  return useContext(AuthContext)
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`))
  return match ? decodeURIComponent(match[2]) : null
}

function setCookie(name: string, value: string, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString()
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessionId, setSessionId] = useState('')
  const [contributorId, setContributorId] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const init = async () => {
      let sid = getCookie('matatu_session_id')
      let cid = getCookie('matatu_contributor_id')

      if (!sid) {
        sid = generateSessionId()
        setCookie('matatu_session_id', sid)
      }
      if (!cid) {
        cid = generateContributorId()
        setCookie('matatu_contributor_id', cid)
      }

      setSessionId(sid)
      setContributorId(cid)

      const supabase = createBrowserClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        await supabase.auth.signInAnonymously()
      }

      setReady(true)
    }
    init()
  }, [])

  return (
    <AuthContext.Provider value={{ sessionId, contributorId, ready }}>
      {children}
    </AuthContext.Provider>
  )
}
