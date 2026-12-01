export const isValidServiceSelection = (services, categories) => {
  if (!Array.isArray(services) || services.length < 1 || services.length > 2) {
    return false;
  }
  if (new Set(services).size !== services.length) {
    return false;
  }

  const categoriesByValue = new Map(categories.map((category) => [category.value, category]));
  const selectedCategories = services.map((service) => categoriesByValue.get(service));
  if (selectedCategories.some((category) => !category)) {
    return false;
  }
  if (selectedCategories.length === 1) {
    return true;
  }

  const [first, second] = selectedCategories;
  return first.pairsWith?.includes(second.value) && second.pairsWith?.includes(first.value);
};
