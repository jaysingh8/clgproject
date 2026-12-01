import { body, validationResult } from "express-validator";
import { SERVICE_CATEGORY_VALUES, isValidServiceSelection } from "../constants/serviceCategories.js";



function validationResultReq (req, res, next)  {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array(),
    });
  }

  next();
};

const validateProfessions = (value) => {
  let parsed;
  try {
    parsed = typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    throw new Error("Services must be a valid array");
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("Select at least one service");
  }
  if (new Set(parsed).size !== parsed.length || !parsed.every((item) => SERVICE_CATEGORY_VALUES.includes(item))) {
    throw new Error("Select valid services");
  }
  if (!isValidServiceSelection(parsed)) {
    throw new Error("Choose one service, or pair Photographer with Videographer or Video Editor");
  }
  return true;
};

const validateContact = (value) => {
  const digits = value.match(/\d/g) || [];
  if (!/^\+?[0-9\s().-]+$/.test(value) || digits.length < 7 || digits.length > 15) {
    throw new Error("Enter a valid contact number");
  }
  return true;
};

export const profileValidator = [
  body("contact")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Contact number is required")
    .custom(validateContact),

  body("bio")
    .isString()
    .withMessage("Bio must be text")
    .trim()
    .notEmpty()
    .withMessage("Bio is required")
    .isLength({ max: 500 })
    .withMessage("Bio cannot exceed 500 characters"),

  body("experience")
    .notEmpty()
    .withMessage("Experience is required")
    .isFloat({ min: 0, max: 100 })
    .withMessage("Experience must be between 0 and 100 years"),

  body("city")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("City is required")
    .isLength({ max: 100 })
    .withMessage("City cannot exceed 100 characters"),
  body("state")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage("State cannot exceed 100 characters"),
  body("serviceArea")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 120 })
    .withMessage("Service area cannot exceed 120 characters"),
  body("pricePerHour")
    .optional({ checkFalsy: true })
    .isFloat({ min: 0, max: 1000000 })
    .withMessage("Hourly price must be between 0 and 1,000,000"),
  body("profession").custom(validateProfessions),

body("equipments")
    .custom((value) => {
        let parsed;
        try {
            parsed = typeof value === "string" ? JSON.parse(value) : value;
        } catch {
            throw new Error("Equipments must be a valid array");
        }
        if (!Array.isArray(parsed) || parsed.length > 20 ||
            parsed.some((item) => typeof item !== "string" || item.trim().length > 100)) {
            throw new Error("Enter up to 20 equipment or professional details (100 characters each)");
        }
        return true;
    }),

  validationResultReq
];

export const providerServicesValidator = [
  body("profession").custom(validateProfessions),
  validationResultReq,
];

export const providerLocationValidator = [
  body("city")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("City is required")
    .isLength({ max: 100 })
    .withMessage("City cannot exceed 100 characters"),
  body("state")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage("State cannot exceed 100 characters"),
  body("serviceArea")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 120 })
    .withMessage("Service area cannot exceed 120 characters"),
  validationResultReq,
];