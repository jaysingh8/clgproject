export const getRoleHomePath = (user) => {
  if (user?.role === "getter") {
    return user.profileCompleted ? "/dashboard" : "/profile";
  }

  if (user && !user.profileCompleted) {
    return "/register";
  }

  return "/";
};
