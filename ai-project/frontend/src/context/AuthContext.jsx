
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  loginUser,
  getCurrentUser,
  getProfilePhoto,
  uploadProfilePhoto,
  logoutUser as clearSession,
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null)
  const profilePhotoUrlRef = useRef(null)

  const replaceProfilePhoto = useCallback((photo) => {
    const nextUrl = URL.createObjectURL(photo)

    if (profilePhotoUrlRef.current) {
      URL.revokeObjectURL(profilePhotoUrlRef.current)
    }

    profilePhotoUrlRef.current = nextUrl
    setProfilePhotoUrl(nextUrl)
  }, [])

  const clearProfilePhoto = useCallback(() => {
    if (profilePhotoUrlRef.current) {
      URL.revokeObjectURL(profilePhotoUrlRef.current)
      profilePhotoUrlRef.current = null
    }

    setProfilePhotoUrl(null)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
    clearProfilePhoto()
  }, [clearProfilePhoto])

  const saveProfilePhoto = useCallback(async (file) => {
    await uploadProfilePhoto(file)
    replaceProfilePhoto(file)
  }, [replaceProfilePhoto])

  const login = useCallback(async (email, password) => {
    const response = await loginUser(email, password)
    const token = response.data.access_token

    if (!token) {
      throw new Error('Login response did not contain an access token.')
    }

    sessionStorage.setItem('nexus_access_token', token)

    try {
      const userResponse = await getCurrentUser()
      setUser(userResponse.data)
      return userResponse.data
    } catch (error) {
      clearSession()
      throw error
    }
  }, [])

  useEffect(() => {
    let active = true

    async function restoreSession() {
      const token = sessionStorage.getItem('nexus_access_token')

      if (!token) {
        if (active) setLoading(false)
        return
      }

      try {
        const response = await getCurrentUser()
        if (active) setUser(response.data)
      } catch {
        clearSession()
        if (active) setUser(null)
      } finally {
        if (active) setLoading(false)
      }
    }

    restoreSession()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    if (!user?.has_profile_photo) {
      clearProfilePhoto()
      return () => {
        active = false
      }
    }

    getProfilePhoto()
      .then((response) => {
        if (active) replaceProfilePhoto(response.data)
      })
      .catch((error) => {
        if (active) {
          console.error('Profile photo loading failed:', error)
          clearProfilePhoto()
        }
      })

    return () => {
      active = false
    }
  }, [
    user?.id,
    user?.has_profile_photo,
    clearProfilePhoto,
    replaceProfilePhoto,
  ])

  useEffect(() => () => {
    if (profilePhotoUrlRef.current) {
      URL.revokeObjectURL(profilePhotoUrlRef.current)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        profilePhotoUrl,
        saveProfilePhoto,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
