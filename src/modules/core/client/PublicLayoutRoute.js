import React from "react";
import { useSelector } from "react-redux";
import { Outlet, Navigate, useLocation } from "react-router";
import ThemeToggle from "./components/ThemeToggle";

export default function PublicLayoutRoute() {
    const location = useLocation();
    const loggedInUser = useSelector(state => state.userReducer.loggedInUser);

    return (
        loggedInUser ? (
            <Navigate to={location.state?.from || "/"} replace/>
        ) : (
            <>
                <div className="auth-theme-controls"><ThemeToggle/></div>
                <Outlet/>
            </>
        )
    );
}
