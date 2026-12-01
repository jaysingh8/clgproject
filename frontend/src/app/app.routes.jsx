import React, { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, useLocation } from 'react-router'
import { useSelector } from 'react-redux'
import ProtectedRoute from '../features/auth/components/ProtectedRoute'
import { getRoleHomePath } from '../features/auth/roleNavigation'
import AppLayout from './AppLayout'
import DivineLoader from '../features/shared/components/DivineLoader'

// Lazy-loaded page components — they only load when the user visits that route
const Register = lazy(() => import('../features/auth/page/Register'))
const Login = lazy(() => import('../features/auth/page/Login'))
const MyAccount = lazy(() => import('../features/auth/page/MyAccount'))
const Profile = lazy(() => import('../features/serviceProvider/pages/Profile'))
const Portfolio = lazy(() => import('../features/serviceProvider/pages/Portfolio'))
const Default = lazy(() => import('../features/serviceProvider/pages/Default'))
const BrowseProfiles = lazy(() => import('../features/serviceProvider/pages/BrowseProfiles'))
const MyProfile = lazy(() => import('../features/serviceProvider/pages/MyProfile'))
const PhotographerDashboard = lazy(() => import('../features/serviceProvider/pages/PhotographerDashboard'))
const AllPhotograherDetails = lazy(() => import('../features/serviceProvider/pages/AllPhotograherDetails'))
const MyBookings = lazy(() => import('../features/booking/page/MyBookings'))
const ProviderBookings = lazy(() => import('../features/booking/page/ProviderBookings'))
const InstantBooking = lazy(() => import('../features/booking/page/InstantBooking'))
const EventBooking = lazy(() => import('../features/eventbooking/page/EventBooking'))
const Messages = lazy(() => import('../features/chat/pages/Messages'))
const EditingProjects = lazy(() => import('../features/editingProjects/pages/EditingProjects'))
const SavedProviders = lazy(() => import('../features/serviceProvider/pages/SavedProviders'))

// Loading fallback shown while a page chunk is loading
const PageLoader = () => <DivineLoader message="Loading..." />

// Wraps a route element with Suspense for lazy loading
const LazyRoute = ({ children }) => (
  <Suspense fallback={<PageLoader />}>
    {children}
  </Suspense>
)

const HomeRoute = () => {
    const user = useSelector((state) => state.auth.user)
    if (user?.role === "getter") {
        return <Navigate to={getRoleHomePath(user)} replace />
    }
    if (user?.role === "user" && !user.profileCompleted) {
        return <Navigate to="/register" replace />
    }

    return <LazyRoute><Default /></LazyRoute>
}

const GuestOnlyRoute = ({ children }) => {
    const user = useSelector((state) => state.auth.user)
    const location = useLocation()
    if (!user) return children

    if (user.role === "user" && !user.profileCompleted) {
        return location.pathname === "/register"
            ? children
            : <Navigate to="/register" replace />
    }

    return <Navigate to={getRoleHomePath(user)} replace />
}

export const routes = createBrowserRouter([
    { path: "/register", element: <GuestOnlyRoute><LazyRoute><Register /></LazyRoute></GuestOnlyRoute> },
    { path: "/login", element: <GuestOnlyRoute><LazyRoute><Login /></LazyRoute></GuestOnlyRoute> },
    {
        element: <AppLayout />,
        children: [
            { path: "/", element: <HomeRoute /> },
            {
                path: "/my-profile",
                element: (
                    <ProtectedRoute role="user">
                        <LazyRoute><MyAccount /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/profile",
                element: (
                    <ProtectedRoute role="getter" allowIncompleteProfile>
                        <LazyRoute><Profile /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/browse",
                element: (
                    <LazyRoute><AllPhotograherDetails /></LazyRoute>
                )
            },
            {
                path: "/saved-providers",
                element: (
                    <ProtectedRoute role="user">
                        <LazyRoute><SavedProviders /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/browse/:id",
                element: (
                    <LazyRoute><BrowseProfiles /></LazyRoute>
                )
            },
            {
                path: "/portfolio",
                element: (
                    <ProtectedRoute role="getter">
                        <LazyRoute><Portfolio /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/dashboard/profile",
                element: (
                    <ProtectedRoute role="getter">
                        <LazyRoute><MyProfile /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/dashboard",
                element: (
                    <ProtectedRoute role="getter">
                        <LazyRoute><PhotographerDashboard /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/findProfile",
                element: (
                    <LazyRoute><AllPhotograherDetails /></LazyRoute>
                )
            },
            {
                path: "/serviceProviderHome",
                element: (
                    <ProtectedRoute role="getter">
                        <Navigate to="/dashboard" replace />
                    </ProtectedRoute>
                )
            },
            {
                path: "/instant-booking",
                element: (
                    <ProtectedRoute role="user">
                        <LazyRoute><InstantBooking /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/my-bookings",
                element: (
                    <ProtectedRoute role="user">
                        <LazyRoute><MyBookings /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/event-booking",
                element: (
                    <ProtectedRoute role="user">
                        <LazyRoute><EventBooking /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/provider-bookings",
                element: (
                    <ProtectedRoute role="getter">
                        <LazyRoute><ProviderBookings /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/messages",
                element: (
                    <ProtectedRoute>
                        <LazyRoute><Messages /></LazyRoute>
                    </ProtectedRoute>
                )
            },
            {
                path: "/editing-projects",
                element: (
                    <ProtectedRoute>
                        <LazyRoute><EditingProjects /></LazyRoute>
                    </ProtectedRoute>
                )
            }
        ]
    }
])

export default routes