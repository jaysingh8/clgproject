import jwt from 'jsonwebtoken'
import userModel from "../models/user.model.js"
import {config} from "../config/config.js"

export const authenticateUser = async (req,res,next)=>{
    const token = req.cookies?.token

    if(!token){
        return res.status(401).json({
            success:false,
            message:"Unauthorized"
        })
    }

    let decode;
    try {
        decode = jwt.verify(token,config.JWT_SECRET)
    } catch (_error) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized"
        })
    }

    const user = await userModel.findById(decode.id).select("-password")
    if(!user){
        return res.status(401).json({
            success: false,
            message: "User not found"
        })
    }

    req.user = user
    return next()
}