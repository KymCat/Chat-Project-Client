import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getRedirectFromSearch } from "../features/auth/redirect";
import { hasPostLogoutNotice } from "../features/auth/notice";
import {
  AdminAccessProvider,
  useAdminAccess,
} from "../features/admin/AdminAccessProvider";
import { useAuth } from "./AuthProvider";

const LOGIN_LOADING_TEXT = "Get Over the World 🌐";
const SESSION_LOADING_TEXT = "$ session --restore";
const TYPING_INTERVAL_MS = 65;
const COMPLETION_DELAY_MS = 320;

interface LoadingScreenProps {
  overlay?: boolean;
  onComplete?: () => void;
}

export function LoadingScreen({ overlay = false, onComplete }: LoadingScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [displayedText, setDisplayedText] = useState("");
  const loadingText = overlay ? LOGIN_LOADING_TEXT : SESSION_LOADING_TEXT;

  useEffect(() => {
    const characters = Array.from(loadingText);
    let characterIndex = 0;
    let completionTimeoutId: number | undefined;

    if (!overlay || prefersReducedMotion) {
      setDisplayedText(loadingText);
      if (onComplete) {
        completionTimeoutId = window.setTimeout(onComplete, COMPLETION_DELAY_MS);
      }

      return () => {
        if (completionTimeoutId !== undefined) {
          window.clearTimeout(completionTimeoutId);
        }
      };
    }

    setDisplayedText("");
    const typingIntervalId = window.setInterval(() => {
      characterIndex += 1;
      setDisplayedText(characters.slice(0, characterIndex).join(""));

      if (characterIndex >= characters.length) {
        window.clearInterval(typingIntervalId);
        if (onComplete) {
          completionTimeoutId = window.setTimeout(onComplete, COMPLETION_DELAY_MS);
        }
      }
    }, TYPING_INTERVAL_MS);

    return () => {
      window.clearInterval(typingIntervalId);
      if (completionTimeoutId !== undefined) {
        window.clearTimeout(completionTimeoutId);
      }
    };
  }, [loadingText, onComplete, overlay, prefersReducedMotion]);

  return (
    <motion.div
      className={overlay ? "loading-screen is-overlay" : "loading-screen"}
      aria-label={loadingText}
      aria-live="polite"
      role="status"
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.38,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <p className="loading-typing-text" aria-hidden="true">
        {displayedText}
        <span className="loading-typing-cursor">█</span>
      </p>
    </motion.div>
  );
}

export function ProtectedRoute() {
  const location = useLocation();
  const {
    accessToken,
    isBootstrapping,
    isLoginTransitionPending,
    completeLoginTransition,
  } = useAuth();

  if (isBootstrapping) return <LoadingScreen />;
  if (!accessToken) {
    const requestedPath = hasPostLogoutNotice()
      ? "/chat"
      : `${location.pathname}${location.search}`;
    const loginPath = requestedPath === "/chat"
      ? "/login"
      : `/login?redirect=${encodeURIComponent(requestedPath)}`;
    return <Navigate to={loginPath} replace />;
  }

  return (
    <AdminAccessProvider accessToken={accessToken}>
      <Outlet />
      <AnimatePresence initial={false}>
        {isLoginTransitionPending && (
          <LoadingScreen overlay onComplete={completeLoginTransition} />
        )}
      </AnimatePresence>
    </AdminAccessProvider>
  );
}

export function AdminRoute() {
  const { status, retry } = useAdminAccess();

  if (status === "checking") return <LoadingScreen />;
  if (status === "denied") {
    return (
      <Navigate
        to="/chat"
        replace
        state={{ notice: "관리자 권한이 없습니다." }}
      />
    );
  }
  if (status === "error") {
    return (
      <main className="loading-screen admin-access-error" role="alert">
        <p>관리자 권한을 확인하지 못했습니다.</p>
        <button type="button" onClick={retry}>다시 시도</button>
      </main>
    );
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { accessToken, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) return <LoadingScreen />;
  return accessToken
    ? <Navigate to={getRedirectFromSearch(location.search)} replace />
    : <Outlet />;
}
