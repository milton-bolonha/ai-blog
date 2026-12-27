import { useEffect, useRef } from "react";
import { MenuCloseIcon } from "@/components/icons/MenuCloseIcon";
import { useLanguage } from "@/contexts/LanguageContext";
import Image from "next/image";
import Link from "next/link";
import { UserButton, CustomSignInButton, CustomSignOutButton, SignedIn, SignedOut } from "./AccountControls";
import { ACQUISITION_URL } from "@/lib/contacts";
import menuSettings from "../../../../content/settings/mainMenu.json";

interface MenuProps {
  isVisible: boolean;
  onClose: () => void;
}

export function MainMenuLinks({ onClose }: { onClose?: () => void }) {
  const className = onClose
    ? "w-full text-center py-3 rounded-full text-zinc-200 hover:bg-zinc-800 hover:text-[#ffd400] transition-colors"
    : "px-3.5 py-2 rounded-full text-zinc-300 hover:bg-zinc-800/70 hover:text-white transition-colors";
  return <>
    {menuSettings.mainMenu.map(({ href, label }) => (
      <Link key={href} href={href} className={className} onClick={onClose}>{label}</Link>
    ))}
    <Link href={ACQUISITION_URL} onClick={onClose} className={onClose
      ? "w-full text-center mt-2 py-3.5 rounded-full bg-[#ffd400] text-black hover:bg-[#ffe566] font-bold uppercase tracking-wider text-xs shadow-md"
      : "ml-2 px-5 py-2.5 rounded-full bg-[#ffd400] text-black hover:bg-[#ffe566] font-bold transition-all shadow-md hover:shadow-yellow-500/20"}>
      Garantir Meu Exemplar
    </Link>
  </>;
}

export const Menu = ({ isVisible, onClose }: MenuProps) => {
  const { t } = useLanguage();
  const overlay = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = overlay.current;
    if (!isVisible || !dialog) return;
    dialog.showModal();
    dialog.querySelector("button")?.focus();
    const desktop = window.matchMedia("(min-width: 64rem)");
    desktop.addEventListener("change", onClose);
    return () => {
      desktop.removeEventListener("change", onClose);
      dialog.close();
    };
  }, [isVisible, onClose]);

  return (
    <dialog
      ref={overlay}
      className="site-overlay fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none border-0 bg-black/40 p-0 backdrop-blur-sm lg:hidden"
      aria-label="Navegação da escola"
      onCancel={onClose}
      onClick={onClose}
    >
      <div
        className="w-full bg-[#09090b] text-white h-fit max-h-dvh overflow-y-auto shadow-2xl py-6 px-6 border-b border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <Link href="/" onClick={onClose} className="flex items-center gap-3">
            <Image
              src="/logo-mobile.png"
              alt="Instituto Organizacionista"
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg object-cover border border-zinc-700"
            />
            <span className="font-bold text-white text-base">
              Escola de Artes Gráficas e Design
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <button onClick={onClose} aria-label="Fechar Menu">
              <MenuCloseIcon className="fill-white w-7 h-7" />
            </button>
          </div>
        </div>
        <nav id="menu-principal-mobile" aria-label="Menu principal" className="flex flex-col gap-1 text-sm p-1 font-semibold uppercase tracking-wider">
          <MainMenuLinks onClose={onClose} />

          {/* Botões de Login */}
          {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && (
            <div className="mt-4 flex flex-col gap-3 items-center w-full">
              <SignedIn>
                <div className="flex items-center gap-3">
                  <UserButton />
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {t("auth.loggedIn") || "Logged in"}
                  </span>
                </div>
                <CustomSignOutButton />
              </SignedIn>

              <SignedOut>
                <CustomSignInButton />
              </SignedOut>
            </div>
          )}
        </nav>
      </div>
    </dialog>
  );
};
