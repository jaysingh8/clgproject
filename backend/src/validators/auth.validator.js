import {body , validationResult} from "express-validator"



function validationResultReq(req,res,next){
    const errors = validationResult(req);
    
    if(!errors.isEmpty()){
        return res.status(400).json({errors : errors.array()})
    }
    next()
}

const validateContact = (value) => {
    const digits = value.match(/\d/g) || [];
    if (!/^\+?[0-9\s().-]+$/.test(value) || digits.length < 7 || digits.length > 15) {
        throw new Error("Enter a valid phone number");
    }
    return true;
};

export const registerValidator = [
    body("email")
        .trim()
        .normalizeEmail()
        .isEmail().withMessage("email is invalid")
        .notEmpty().withMessage("email is required"),

    body("fullname")
        .isString()
        .trim()
        .notEmpty().withMessage("Name is required")
        .isLength({min:3, max:100}).withMessage("Name must contain 3 to 100 characters"),
    body("password")
        .notEmpty().withMessage("password is required")
        .isLength({min:6}).withMessage("password length should be contain atleast 6 letter")
        .matches(/^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/).withMessage("Password must contain at least one letter, one number, and one special character"),
    body("contact").custom((value, { req }) => {
        const isProvider = req.body.isGetter === true || req.body.isGetter === "true";
        if (value === undefined || value === null || value === "") {
            if (isProvider) throw new Error("Contact number is required for a professional account");
            return true;
        }
        if (typeof value !== "string") throw new Error("Enter a valid contact number");
        return validateContact(value.trim());
    }),
    body("isGetter")
        .optional()
        .isBoolean().withMessage("isGetter must be a boolean value")
        .toBoolean(),
    validationResultReq

]

export const customerProfileValidator = [
    body("fullname")
        .isString()
        .trim()
        .notEmpty().withMessage("Name is required")
        .isLength({min:3, max:100}).withMessage("Name must contain 3 to 100 characters"),
    body("contact")
        .optional({ checkFalsy: true })
        .isString()
        .trim()
        .custom(validateContact),
    body("city")
        .isString()
        .trim()
        .notEmpty().withMessage("City is required")
        .isLength({max:100}).withMessage("City cannot exceed 100 characters"),
    body("state")
        .optional({ checkFalsy: true })
        .isString()
        .trim()
        .isLength({max:100}).withMessage("State cannot exceed 100 characters"),
    validationResultReq
]


export const loginValidator = [
    body("email")
        .trim()
        .normalizeEmail()
        .notEmpty().withMessage("email is required")
        .isEmail().withMessage("email is invalid"),
    body("password")
        .notEmpty().withMessage("password is required"),

    validationResultReq

]