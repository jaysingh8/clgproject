import userModel from "../models/user.model.js";
import profileModel from "../models/profile.model.js";
import { config } from "../config/config.js";
import jwt from "jsonwebtoken"

const serializeUser = (user) => ({
    id: user._id,
    email: user.email,
    contact: user.contact,
    fullname: user.fullname,
    city: user.city,
    state: user.state,
    role: user.role,
    profileCompleted: user.profileCompleted,
    savedProviders: (user.savedProviders || []).map((profileId) => profileId.toString()),
});

const syncProviderProfileCompletion = async (user) => {
    if (user.role === "getter" && !user.profileCompleted &&
        await profileModel.exists({ user: user._id })) {
        user.profileCompleted = true;
        await user.save();
    }
    return user;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const findUserByEmail = async (email) => {
    const normalizedEmail = email.trim().toLowerCase();
    const exactMatch = await userModel.findOne({ email: normalizedEmail });
    if (exactMatch) return exactMatch;

    return userModel.findOne({
        email: { $regex: `^${escapeRegex(normalizedEmail)}$`, $options: "i" },
    });
};

async function sendToken(user , res, message) {
    await syncProviderProfileCompletion(user);
    const token = jwt.sign({id:user._id},config.JWT_SECRET,{expiresIn:"7d"})

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })

    res.status(200).json({
        message,
        success:true,
        user: serializeUser(user)
    })
}

export const register = async (req,res)=>{
   const {fullname , email , password , isGetter,contact}= req.body

   try {
       const normalizedContact = contact?.trim() || undefined;
       const duplicateQuery = [{ email }];
       if (normalizedContact) duplicateQuery.push({ contact: normalizedContact });
       const isUserExist = await userModel.findOne({ $or: duplicateQuery }) || await findUserByEmail(email);

       if(isUserExist){
        return res.status(409).json({
            success:false,
            message:"user already exist"
        })
       }

       const user = await userModel.create({
        fullname,
        email,
        password,
        contact: normalizedContact,
        role:isGetter?"getter":"user"
       })

       await sendToken(user,res,"Register successfully")
   } catch (error) {
    if (error.code === 11000) {
        return res.status(409).json({ success: false, message: "An account with this email already exists" });
    }
    console.log(error);
    
    return res.status(500).json({message:"server error"})
   }
}


export const login = async (req,res)=>{ 
    const {email , password}=req.body;

    try {
        
        const user = await findUserByEmail(email)
    
        if(!user){
            return res.status(401).json({
                success:false,
                message:"email or password is incorrect"
            })
        }

        if (!user.password) {
            return res.status(401).json({
                success:false,
                message:"This account uses Google login. Please sign in with Google."
            })
        }

        const isMatch = await user.comparePassword(password)
        if(!isMatch){
            return res.status(401).json({
                success:false, 
                message:"email or password is incorrect"
            })
        }
        await sendToken(user,res,"user login successfully")
    } catch (error) {
        console.log(error);
        
        return res.status(500).json({message:"server error"})
    }
}

export const getMe = async(req,res)=>{
    try {
        await syncProviderProfileCompletion(req.user);
        return res.status(200).json({
            message:"User fetched successfully",
            user: serializeUser(req.user),
            success:true,
        });
    } catch (error) {
        console.error("Could not fetch user", error);
        return res.status(500).json({ success: false, message: "Could not fetch user" });
    }
}

export const updateCustomerProfile = async (req, res) => {
    try {
        const contact = req.body.contact?.trim() || undefined;
        if (contact) {
            const existingContact = await userModel.findOne({
                contact,
                _id: { $ne: req.user._id },
            }).select("_id");
            if (existingContact) {
                return res.status(409).json({
                    success: false,
                    message: "This phone number is already associated with another account",
                });
            }
        }

        const profileFields = {
            fullname: req.body.fullname.trim(),
            city: req.body.city.trim(),
            state: (req.body.state || "").trim(),
            profileCompleted: true,
        };
        const update = contact
            ? { $set: { ...profileFields, contact } }
            : { $set: profileFields, $unset: { contact: 1 } };
        const user = await userModel.findByIdAndUpdate(
            req.user._id,
            update,
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: serializeUser(user),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not update your profile" });
    }
};

export const logout = (_req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/"
    });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully"
    });
};

const googleRoleCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google/callback",
};

export const googleCallback = async(req,res)=>{

    const { id ,displayName , emails } = req.user
    const requestedRole = req.cookies?.googleRegistrationRole === "getter" ? "getter" : "user";
    const clearRegistrationRole = () => res.clearCookie("googleRegistrationRole", googleRoleCookieOptions);
      
    const email = emails?.[0]?.value;
    if (!email) {
        clearRegistrationRole();
        return res.redirect(`${config.FRONTEND_URL}/login?error=google_email_unavailable`);
    }

    let user = await findUserByEmail(email)

    if (user && requestedRole === "getter" && user.role !== "getter") {
        clearRegistrationRole();
        return res.redirect(`${config.FRONTEND_URL}/register?error=google_provider_account_conflict`);
    }

    if(!user){
        user = await userModel.create({
           email ,
           fullname:displayName,
           googleId:id,
           role: requestedRole,
        })
    } else {
        // Update existing user with Google info
        user.googleId = id;
        // Use fullname from Google if user didn't set one via email/password
        if (!user.fullname) {
            user.fullname = displayName;
        }
        await user.save();
    }

    await syncProviderProfileCompletion(user);
    const token = jwt.sign({id:user._id},config.JWT_SECRET,{expiresIn:"7d"})

    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000
    })
    clearRegistrationRole();
    
    const destination = user.role === "getter"
        ? (user.profileCompleted ? "/dashboard" : "/profile")
        : (user.profileCompleted ? "/" : "/register");
    return res.redirect(`${config.FRONTEND_URL}${destination}`)
}