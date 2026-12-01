import { useCallback } from "react"
import { setAllProfiles, setLoading, setProfile } from "../state/profile.slice.js"
import { profile as createProfile, portfolio, updateProfileServices as updateProfileServicesApi, updateProviderLocation as updateProviderLocationApi, updateProviderDateAvailability as updateProviderDateAvailabilityApi, getProfile, getAllProfile, profileDetails, isActive } from "../services/profile.api.js"
import { useDispatch, useSelector } from "react-redux"

export const useProfile = () => {
    const dispatch = useDispatch()
    const { profile } = useSelector((state) => state.profile)

    // now takes a FormData object built by the caller (see Profile.jsx)
    async function handleProfile(formData) {
        try {
            dispatch(setLoading(true))
            const data = await createProfile(formData)
            dispatch(setProfile(data.data))
            return data.data
        } catch (error) {
            console.error("Profile creation failed", error);
            throw error;
        } finally {
            dispatch(setLoading(false))
        }
    }

    async function handlePortfolio(formData) {
        try {
            dispatch(setLoading(true))
            const data = await portfolio(formData)
            dispatch(setProfile(data.data))
            return data.data
        } catch (error) {
            console.error("Portfolio upload failed", error);
            throw error;
        } finally {
            dispatch(setLoading(false))
        }
    }

    async function handleUpdateProfileServices(profession) {
        try {
            dispatch(setLoading(true))
            const data = await updateProfileServicesApi(profession)
            dispatch(setProfile(data.data))
            return data.data
        } catch (error) {
            console.error("Provider services update failed", error)
            throw error
        } finally {
            dispatch(setLoading(false))
        }
    }

    async function handleUpdateProviderLocation(location) {
        try {
            dispatch(setLoading(true))
            const data = await updateProviderLocationApi(location)
            dispatch(setProfile({ ...profile, ...data.data }))
            return data.data
        } catch (error) {
            console.error("Provider location update failed", error)
            throw error
        } finally {
            dispatch(setLoading(false))
        }
    }

    async function handleUpdateProviderDateAvailability(date, available) {
        try {
            dispatch(setLoading(true))
            const data = await updateProviderDateAvailabilityApi(date, available)
            dispatch(setProfile({ ...profile, unavailableDates: data.unavailableDates }))
            return data
        } catch (error) {
            console.error("Provider date availability update failed", error)
            throw error
        } finally {
            dispatch(setLoading(false))
        }
    }

    async function handleGetProfile() {
        try {
            dispatch(setLoading(true))
            const data = await getProfile()
            dispatch(setProfile(data.userDetail))
            return data.userDetail
        } catch (error) {
            console.error("Get profile failed", error)
            throw error
        } finally {
            dispatch(setLoading(false))
        }
    }

    const handleGetAllProfile = useCallback(async (page = 1, limit = 20, filters = {}) => {
        try {
            dispatch(setLoading(true))
            const data = await getAllProfile(page, limit, filters)
            dispatch(setAllProfiles(data.profile))
            return data
        } catch (error) {
            console.error("Get profile failed", error)
            throw error
        } finally {
            dispatch(setLoading(false))
        }
    }, [dispatch])

    async function handleDetail(profileId) {
        try {
            const data = await profileDetails(profileId)
            return data.profile
        } catch (error) {
            console.error("Get profile detail failed", error)
        }
    }

    async function handleIsActive() {
        try {
            if (profile?.status === "busy") {
                throw new Error("You cannot change your availability while a booking is in progress.")
            }

            let coordinates = {};
            if (profile?.status !== "active") {
                if (!navigator.geolocation) {
                    throw new Error("Location access is unavailable in this browser. You must share your location to go online.")
                }

                try {
                    const position = await new Promise((resolve, reject) => {
                        navigator.geolocation.getCurrentPosition(resolve, reject, {
                            timeout: 8000,
                            enableHighAccuracy: true,
                        })
                    })
                    coordinates = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                    }
                } catch (geoError) {
                    console.warn("Could not obtain provider location", geoError)
                    throw new Error("Allow location access to go online so nearby clients can find you.")
                }
            }

            const data = await isActive(coordinates)
            await handleGetProfile();
            return data;
        } catch (error) {
            console.error("Toggle status failed", error);
            throw error;
        }
    }

    return { handleProfile, handlePortfolio, handleUpdateProfileServices, handleUpdateProviderLocation, handleUpdateProviderDateAvailability, handleGetProfile, handleGetAllProfile, handleDetail, handleIsActive }
}