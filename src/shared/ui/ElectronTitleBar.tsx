import { useEffect, useState } from "react";

interface SessionNavigation extends EventTarget {
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}

export function ElectronTitleBar() {
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  useEffect(() => {
    const { navigation } = window as Window & { navigation?: SessionNavigation };
    if (!navigation) return;

    const updateControls = () => {
      setCanGoBack(navigation.canGoBack);
      setCanGoForward(navigation.canGoForward);
    };

    updateControls();
    navigation.addEventListener("currententrychange", updateControls);
    return () => navigation.removeEventListener("currententrychange", updateControls);
  }, []);

  return (
    <div className="electron-titlebar">
      <nav className="electron-titlebar-navigation" aria-label="방문 기록">
        <button
          type="button"
          aria-label="뒤로가기"
          title="뒤로가기"
          disabled={!canGoBack}
          onClick={() => window.history.back()}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20">
            <path d="M15 10H5m0 0 4-4m-4 4 4 4" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="앞으로가기"
          title="앞으로가기"
          disabled={!canGoForward}
          onClick={() => window.history.forward()}
        >
          <svg aria-hidden="true" viewBox="0 0 20 20">
            <path d="M5 10h10m0 0-4-4m4 4-4 4" />
          </svg>
        </button>
      </nav>
      <span>Veritas</span>
    </div>
  );
}
