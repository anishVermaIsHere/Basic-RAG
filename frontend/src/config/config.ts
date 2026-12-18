
import asstAvatar from "@/assets/look_ai_logo.png";

const appConfig = {
    appName: "LookAI",
    assistantAvatar: asstAvatar,
    baseUrl: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
    test: {
        email: import.meta.env.VITE_LOGIN_EMAIL,
        password: import.meta.env.VITE_LOGIN_PASSWORD
    },
    google: {
        clientId: import.meta.env.VITE_AUTH_GOOGLE_ID,
        secretKey: import.meta.env.VITE_AUTH_GOOGLE_SECRET
    }
};


export default appConfig;
