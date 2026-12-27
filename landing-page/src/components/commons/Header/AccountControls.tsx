import dynamic from "next/dynamic";

const UserButton = dynamic(() => import("@clerk/nextjs").then(mod => mod.UserButton), { ssr: false });
const CustomSignInButton = dynamic(() => import("../clerk/SignInButton").then(mod => mod.CustomSignInButton), { ssr: false });
const CustomSignOutButton = dynamic(() => import("../clerk/SignOutButton").then(mod => mod.CustomSignOutButton), { ssr: false });
const SignedIn = dynamic(
  () => import("@clerk/nextjs").then((mod) => mod.SignedIn),
  { ssr: false },
);
const SignedOut = dynamic(
  () => import("@clerk/nextjs").then((mod) => mod.SignedOut),
  { ssr: false },
);

export { UserButton, CustomSignInButton, CustomSignOutButton, SignedIn, SignedOut };
