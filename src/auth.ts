import NextAuth, { NextAuthConfig } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { AuthError } from '@auth/core/errors';
import { jwtDecode } from 'jwt-decode';
import {
  routeAccount,
  routeAccountDeleted,
  routeAdminOverview,
  routeEventsCreate,
  routeEventSubs,
  routeFeedback,
  routeHome,
  routeLogin,
  routeTrickProposals,
  routeTricksPropose,
  routeWffaOverview,
} from './domain/constants/routes';
import { AdministrativeUser } from './domain/enums/administrative-user';
import type { UserType } from './domain/enums/user-type';
import { defaultHeaders } from './infrastructure/clients/default-headers';
import { isManagementRoute } from './functions/is-management-route';

export class LoginRejected extends AuthError {
  status: number;
  serverMessage: string;

  constructor(status: number, serverMessage: string) {
    super(serverMessage);
    this.status = status;
    this.serverMessage = serverMessage;
  }
}

function loginErrorMessage(body: { message?: unknown } | null): string {
  const message = body?.message;
  if (Array.isArray(message)) {
    const text = message.filter((item): item is string => typeof item === 'string' && item.length > 0).join(' ');
    if (text) return text;
  }
  if (typeof message === 'string' && message) return message;
  return 'Login failed.';
}

const credentialsConfig = CredentialsProvider({
  name: 'Credentials',
  credentials: {
    usernameOrEmail: { label: 'Username', type: 'text', placeholder: 'max' },
    password: { label: 'Password', type: 'password' },
  },
  async authorize(credentials): Promise<any> {
    const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/v1/auth/login`;
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify({
        usernameOrEmail: credentials?.usernameOrEmail ?? '',
        password: credentials?.password ?? '',
      }),
      headers: {
        ...defaultHeaders,
      },
    });

    const responseBody = await response.json().catch(() => null);
    if (!response.ok || !responseBody?.accessToken) {
      const status = typeof responseBody?.statusCode === 'number' ? responseBody.statusCode : response.status;
      throw new LoginRejected(status, loginErrorMessage(responseBody));
    }

    return responseBody;
  },
});

const config = {
  providers: [credentialsConfig],

  session: {
    strategy: 'jwt',
  },

  pages: {
    signIn: routeLogin,
  },

  callbacks: {
    authorized({ request: { nextUrl }, auth }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = nextUrl;

      // deny access to routes that require a session
      // TODO: add more protected routes
      if (
        (pathname.startsWith(routeAccount) && pathname !== routeAccountDeleted) ||
        pathname.startsWith(routeFeedback) ||
        pathname.startsWith(routeEventSubs) ||
        pathname.startsWith(routeEventsCreate) ||
        pathname.startsWith(routeWffaOverview) ||
        pathname.startsWith(routeTricksPropose) ||
        pathname.startsWith(routeTrickProposals) ||
        isManagementRoute(pathname)
      ) {
        return !!auth;
      }

      // deny access to /admin routes (logged-out users are sent to login first)
      if (pathname.startsWith(routeAdminOverview) && !auth) {
        return false;
      }
      if (pathname.startsWith(routeAdminOverview) && auth?.user?.username !== AdministrativeUser.ADMIN) {
        return Response.redirect(new URL(routeHome, nextUrl));
      }

      return true;
    },

    async signIn(auth: any) {
      if (auth?.user?.accessToken) return true;

      return false;
    },

    jwt: async ({ token, user, trigger, session }) => {
      // if (trigger === 'update') {
      //   return { ...token, ...session.user };
      // }

      return { ...token, ...user };
    },

    session({ session, token }: { session: any; token: any }) {
      const decoded: any = jwtDecode(token.accessToken);
      session.user = {
        username: decoded.username,
        imageUrl: decoded.imageUrl,
        accessToken: token.accessToken,
        type: decoded.type as UserType | undefined,
      } as any;
      return session;
    },
  },
} satisfies NextAuthConfig;

export const { handlers, auth, signIn, signOut } = NextAuth(config);
