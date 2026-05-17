import { useEffect, useState } from 'react'
import { getToken } from '../api/tokenStorage'
import { getCurrentUserProfile } from '../api/userApi'
import { isAdmin } from '../utils/auth'

export function useIsAdmin() {
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    const token = getToken()
    if (!token) {
      setIsAdminUser(false)
      setChecked(true)
      return
    }

    getCurrentUserProfile()
      .then((user) => {
        setIsAdminUser(isAdmin(user))
      })
      .catch(() => {
        setIsAdminUser(false)
      })
      .finally(() => {
        setChecked(true)
      })
  }, [])

  return { isAdminUser, checked }
}
