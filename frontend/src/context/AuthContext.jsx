
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { demoUsers } from "../data/demoUsers";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useState(() => {
    try {
      const savedUsers = JSON.parse(
        localStorage.getItem("ims_users") || "[]"
      );

      if (!Array.isArray(savedUsers)) {
        return [...demoUsers];
      }

      // Preserve updated demo accounts and registered accounts.
      const combinedUsers = [...demoUsers];

      savedUsers.forEach(savedUser => {
        const index = combinedUsers.findIndex(
          item =>
            item.id === savedUser.id ||
            item.email.toLowerCase() ===
              savedUser.email.toLowerCase()
        );

        if (index !== -1) {
          combinedUsers[index] = {
            ...combinedUsers[index],
            ...savedUser
          };
        } else {
          combinedUsers.push(savedUser);
        }
      });

      return combinedUsers;
    } catch (error) {
      console.error("Unable to load users:", error);
      return [...demoUsers];
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("ims_current_user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  // Persist all users.
  useEffect(() => {
    localStorage.setItem("ims_users", JSON.stringify(users));
  }, [users]);

  // Register a new account.
  const register = userData => {
    const normalizedEmail = userData.email.trim().toLowerCase();

    const existingUser = users.find(
      item => item.email.toLowerCase() === normalizedEmail
    );

    if (existingUser) {
      return {
        success: false,
        message: "An account with this email already exists."
      };
    }

    const newUser = {
      id: `USR${Date.now()}`,
      name: userData.name.trim(),
      email: normalizedEmail,
      password: userData.password,
      role: userData.role,
      phone: ""
    };

    setUsers(previousUsers => [...previousUsers, newUser]);

    return {
      success: true,
      message: "Registration successful. Please login.",
      user: newUser
    };
  };

  // Login with email, password and matching role.
  const login = (email, password, selectedRole) => {
    const normalizedEmail = email.trim().toLowerCase();

    const foundUser = users.find(
      item =>
        item.email.toLowerCase() === normalizedEmail &&
        item.password === password
    );

    if (!foundUser) {
      return {
        success: false,
        message: "Invalid email or password."
      };
    }

    if (foundUser.role !== selectedRole) {
      return {
        success: false,
        message:
          "Selected role does not match your registered account."
      };
    }

    setUser(foundUser);

    localStorage.setItem(
      "ims_current_user",
      JSON.stringify(foundUser)
    );

    return {
      success: true,
      user: foundUser
    };
  };

  // Update the logged-in user's profile.
  const updateProfile = updatedData => {
    if (!user) {
      return {
        success: false,
        message: "Please login to update your profile."
      };
    }

    const name = updatedData.name?.trim();
    const email = updatedData.email?.trim().toLowerCase();
    const phone = updatedData.phone?.trim() || "";

    if (!name) {
      return {
        success: false,
        message: "Please enter your name."
      };
    }

    if (!email) {
      return {
        success: false,
        message: "Please enter your email address."
      };
    }

    const emailExists = users.some(
      item =>
        item.id !== user.id &&
        item.email.toLowerCase() === email
    );

    if (emailExists) {
      return {
        success: false,
        message: "This email address is already in use."
      };
    }

    const updatedUser = {
      ...user,
      name,
      email,
      phone
    };

    // Update current session immediately.
    setUser(updatedUser);

    // Update the saved account.
    setUsers(previousUsers =>
      previousUsers.map(item =>
        item.id === user.id ? updatedUser : item
      )
    );

    // Save both records immediately.
    localStorage.setItem(
      "ims_current_user",
      JSON.stringify(updatedUser)
    );

    const savedUsers = users.map(item =>
      item.id === user.id ? updatedUser : item
    );

    localStorage.setItem(
      "ims_users",
      JSON.stringify(savedUsers)
    );

    return {
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser
    };
  };

  // Logout current user.
  const logout = () => {
    setUser(null);
    localStorage.removeItem("ims_current_user");
  };

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        users,
        user,
        register,
        login,
        logout,
        updateProfile,
        isAuthenticated
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
