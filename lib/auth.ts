
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db";
import { env } from "./env";

import { admin } from "better-auth/plugins";

// Helper function to generate unique username
async function generateUniqueUsername(email: string): Promise<string> {
    const baseName = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    const randomSuffix = Math.floor(Math.random() * 10000);
    let username = `${baseName}${randomSuffix}`;
    
    let counter = 1;
    while (true) {
        const existing = await prisma.user.findUnique({
            where: { username },
        });
        if (!existing) break;
        username = `${baseName}${randomSuffix}${counter}`;
        counter++;
    }
    
    return username;
}

// If your Prisma file is located elsewhere, you can change the path

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql", // or "mysql", "sqlite", ...etc
    }),
    baseURL: env.BETTER_AUTH_URL,
    socialProviders: {
        github: {
            clientId: env.AUTH_GITHUB_CLIENT_ID,
            clientSecret: env.AUTH_GITHUB_CLIENT_SECRET,
        },
        google: {
            clientId: env.AUTH_GOOGLE_CLIENT_ID,
            clientSecret: env.AUTH_GOOGLE_CLIENT_SECRET,
        },
        discord: {
            clientId: env.AUTH_DISCORD_CLIENT_ID,
            clientSecret: env.AUTH_DISCORD_CLIENT_SECRET,
            permissions: 2048 | 16384, // Send Messages + Embed Links
        }
    },
    session: {
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // 1 day
        cookieCache: {
            enabled: true,
            maxAge: 60 * 5, // 5 minutes
        },
    },
    advanced: {
        useSecureCookies: process.env.NODE_ENV === "production",
        cookiePrefix: "better-auth",
        defaultCookieAttributes: {
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
        },
    },
    trustedOrigins: [
        env.BETTER_AUTH_URL,
        ...(process.env.NODE_ENV === "development" ? ["http://localhost:3000"] : []),
    ],
    // Configure redirects
    redirects: {
        signInRedirect: "/dashboard",
        signUpRedirect: "/dashboard",
    },
    user: {
        additionalFields: {
            username: {
                type: "string",
                required: false,
            },
            bio: {
                type: "string",
                required: false,
            },
            role: {
                type: "string",
                required: false,
            },
            banned: {
                type: "boolean",
                required: false,
                defaultValue: false,
            },
            banReason: {
                type: "string",
                required: false,
            },
            banExpires: {
                type: "date",
                required: false,
            }
        }
    },
    plugins: [
        admin(),
    ],
});