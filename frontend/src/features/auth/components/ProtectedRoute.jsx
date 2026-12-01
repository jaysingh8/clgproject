import React from 'react'
import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router'
import { getRoleHomePath } from '../roleNavigation'

const ProtectedRoute = ({ children, role, allowIncompleteProfile = false }) => {
    const user = useSelector(state => state.auth.user)
    const location = useLocation()

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />
    }

    if (user.role === "user" && !user.profileCompleted) {
        return <Navigate to="/register" replace />
    }

    if (role && user.role !== role) {
        return <Navigate to={getRoleHomePath(user)} replace />
    }

    if (user.role === "getter" && !user.profileCompleted && !allowIncompleteProfile) {
        return <Navigate to="/profile" replace />
    }

    if (allowIncompleteProfile && user.profileCompleted) {
        return <Navigate to="/dashboard" replace />
    }

    return children
}

export default ProtectedRoute