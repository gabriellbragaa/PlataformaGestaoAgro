
import {
    createContext,
    useContext,
    useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [token, setToken] = useState(
        () => localStorage.getItem("token")
    );

    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("user");

        return savedUser
            ? JSON.parse(savedUser)
            : null;
    });

    async function login(cpf, senha) {

        const response = await api.post("/usuario/login", {
            cpf,
            senha
        });

        const accessToken = response.data.access_token;
        const usuario = response.data.usuario;

        localStorage.setItem("token", accessToken);
        localStorage.setItem(
            "user",
            JSON.stringify(usuario)
        );

        setToken(accessToken);
        setUser(usuario);

        return usuario;
    }

    function logout() {

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);
    }

    const isAdmin = user?.tipo_usuario === "admin";
    const isUsuario = user?.tipo_usuario === "usuario";

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                isAdmin,
                isUsuario,
                login,
                logout,
                authenticated: !!token
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
