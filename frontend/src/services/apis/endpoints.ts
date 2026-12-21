
export const API_ENDPOINTS = {
    USER: {
        me: "/users/self"
    },
    AUTH: {
        login: "/auth/login",
        register: "/auth/register",
        logout: "/auth/logout",
        refresh: "/auth/refresh",
        googleLogin: "/auth/google"
    },
    CHAT: {
        message: "/chats",
        one: (id: string) => `/chats/${id}`
    },
    DOCUMENT: {
        upload: "/documents/upload",
        all: "/documents",
        one: (id: string) => `/documents/${id}`
    },
    SOURCES: {
        all: "/sources",
        stats: "/sources/stats"
    },
    HEALTH: {
        all: "/health"
    }
}

