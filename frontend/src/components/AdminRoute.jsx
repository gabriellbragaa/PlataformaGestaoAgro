import { useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";

export default function AdminRoute({
    children,
    onRedirectLogin,
    onRedirectDashboard,
}) {
    const { authenticated, isAdmin } = useAuth();

    useEffect(() => {
        if (!authenticated) {
            onRedirectLogin?.();
        } else if (!isAdmin) {
            onRedirectDashboard?.();
        }
    }, [authenticated, isAdmin, onRedirectLogin, onRedirectDashboard]);

    if (!authenticated || !isAdmin) {
        return null;
    }

    return children;
}