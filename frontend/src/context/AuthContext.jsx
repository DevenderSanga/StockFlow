
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import API_BASE_URL from "../services/api";

const AuthContext = createContext(null);

const TOKEN_KEY = "stockflow_token";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore the logged-in session from the backend.
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired.");
        }

        setUser(data.user);
        setCompany(data.company);
      } catch (error) {
        console.error("Session restoration failed:", error.message);

        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
        setCompany(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Register a Warehouse account using an Admin invitation.
  const register = async (userData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: userData.name.trim(),
          email: userData.email.trim().toLowerCase(),
          password: userData.password,
          invitationToken: userData.invitationToken.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Registration failed.",
        };
      }

      return {
        success: true,
        message: data.message || "Registration successful. Please login.",
      };
    } catch (error) {
      console.error("Registration error:", error);

      return {
        success: false,
        message: "Unable to connect to the server. Please try again.",
      };
    }
  };

  // Login with email, password and selected role.
  const login = async (email, password, selectedRole) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          role: selectedRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: data.message || "Invalid login credentials.",
        };
      }

      if (!data.token || !data.user) {
        return {
          success: false,
          message: "Invalid server response.",
        };
      }

      localStorage.setItem(TOKEN_KEY, data.token);

      setUser(data.user);

      // Load company information after successful login.
      const profileResponse = await fetch(`${API_BASE_URL}/auth/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${data.token}`,
        },
      });

      const profileData = await profileResponse.json();

      if (profileResponse.ok) {
        setUser(profileData.user);
        setCompany(profileData.company);
      } else {
        throw new Error(
          profileData.message || "Unable to load account information."
        );
      }

      return {
        success: true,
        user: profileData.user,
      };
    } catch (error) {
      console.error("Login error:", error);

      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setCompany(null);

      return {
        success: false,
        message: error.message || "Unable to connect to the server.",
      };
    }
  };

  // Update profile (backend profile API will be added separately).
  const updateProfile = async () => {
    return {
      success: false,
      message: "Profile updates are not available yet.",
    };
  };

  // Logout.
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setCompany(null);
  };

  const isAuthenticated = Boolean(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        users: [],
        register,
        login,
        logout,
        updateProfile,
        isAuthenticated,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
};
