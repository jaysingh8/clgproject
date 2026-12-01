import SERVICE_CATEGORIES from "../../../../../shared/serviceCategories.json";
import EVENT_TYPE_VALUES from "../../../../../shared/eventTypes.json";
import { isValidServiceSelection as validateServiceSelection } from "../../../../../shared/serviceSelection.js";

export { EVENT_TYPE_VALUES, SERVICE_CATEGORIES };
export const SERVICE_CATEGORY_VALUES = SERVICE_CATEGORIES.map(({ value }) => value);
export const isValidServiceSelection = (services) => validateServiceSelection(services, SERVICE_CATEGORIES);
export const SERVICE_CATEGORY_LABELS = Object.fromEntries(
  SERVICE_CATEGORIES.map(({ value, label }) => [value, label]),
);
export const getServiceCategoryLabel = (value) => SERVICE_CATEGORY_LABELS[value] || value;
export const EVENT_BOOKING_CATEGORY_VALUES = SERVICE_CATEGORIES
  .filter(({ eventBooking }) => eventBooking)
  .map(({ value }) => value);
export const COMBINED_EVENT_BOOKING_CATEGORY_VALUES = SERVICE_CATEGORIES
  .filter(({ combinedEventBooking }) => combinedEventBooking)
  .map(({ value }) => value);
export const INSTANT_BOOKING_CATEGORY_VALUES = SERVICE_CATEGORIES
  .filter(({ instantBooking }) => instantBooking)
  .map(({ value }) => value);
export const EDITING_PROJECT_CATEGORY_VALUES = SERVICE_CATEGORIES
  .filter(({ editingProjects }) => editingProjects)
  .map(({ value }) => value);
