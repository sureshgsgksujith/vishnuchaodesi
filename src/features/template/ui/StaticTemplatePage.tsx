import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { customerTemplateRoutes } from "../../../app/router/customerTemplateRoutes";
import { isCustomerAuthenticated } from "../../auth/utils/customerSession";
import HomeHeader from "../../home/ui/HomeHeader";
import UserHomeHeader from "../../home/ui/UserHomeHeader";
import { useLogoNavigationTarget } from "../../../shared/navigation/logoTarget";

type StaticTemplatePageProps = {
  src: string;
  title: string;
};

const templateRouteBySrc = customerTemplateRoutes.reduce((routeMap, route) => {
  const [srcPath] = route.src.split("?");

  routeMap.set(route.src, route.path);
  if (!route.src.includes("?")) {
    routeMap.set(srcPath, route.path);
  }
  return routeMap;
}, new Map<string, string>());

/**
 * Styles added to every legacy template page shown in the frame.
 * - The template header is hidden because the app shell draws its own, so
 *   the space the checkout page reserves for it is dropped as well.
 * - Phones: the posting card (.login-main.add-list) is sized to the screen
 *   instead of 100% plus its margins, and wide tables (fixed 120px cells)
 *   scroll inside their own box instead of stretching the whole page (the
 *   dashboard wrapper is a table with a floated column, which would grow to
 *   the table's full width, so it becomes a plain block).
 */
const templateFrameStyles = [
  ".hom-top{display:none!important;}",
  ".btn-ser-need-ani,.ani-quo-form{display:none!important;}",
  ".event-checkout-page{padding-top:0!important;}",
  "@media (max-width:767px){",
  ".login-main.add-list{display:flow-root!important;box-sizing:border-box;width:calc(100% - 20px)!important;min-width:0!important;max-width:none!important;margin-left:10px!important;margin-right:10px!important;}",
  "section.ud{width:100%!important;}",
  ".ud-main-inn{display:block!important;}",
  ".ud-main-inn>.ud-cen{float:none!important;width:auto!important;}",
  ".ud table,.login-main table{display:block;max-width:100%;overflow-x:auto;}",
  "}",
].join("");

function isLogoAnchor(anchor: HTMLAnchorElement) {
  return (
    anchor.classList.contains("top-log") ||
    Boolean(anchor.querySelector(".ic-logo")) ||
    Boolean(anchor.querySelector('img[src*="logo-"]'))
  );
}

function getTemplateRoute(url: URL) {
  const exactRoute = templateRouteBySrc.get(`${url.pathname}${url.search}`);

  if (exactRoute) {
    return exactRoute;
  }

  const baseRoute = templateRouteBySrc.get(url.pathname);

  if (baseRoute) {
    return `${baseRoute}${url.search}`;
  }

  return "";
}

function resolveFrameRoute(
  anchor: HTMLAnchorElement,
  frameUrl: string,
  logoTarget: string
) {
  const href = anchor.getAttribute("href")?.trim();

  if (!href || href === "#" || anchor.hasAttribute("download")) {
    return "";
  }

  if (/^(mailto|tel|javascript):/i.test(href)) {
    return "";
  }

  if (isLogoAnchor(anchor)) {
    return logoTarget;
  }

  const url = new URL(href, frameUrl);

  if (url.origin !== window.location.origin) {
    return "";
  }

  const templateRoute = getTemplateRoute(url);

  if (templateRoute) {
    return `${templateRoute}${url.hash}`;
  }

  if (!url.pathname.startsWith("/template-17/") && !url.pathname.includes(".")) {
    return `${url.pathname}${url.search}${url.hash}`;
  }

  return "";
}

export default function StaticTemplatePage({
  src,
  title,
}: StaticTemplatePageProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const navigate = useNavigate();
  const logoTarget = useLogoNavigationTarget();
  const [isAuthenticated, setIsAuthenticated] = useState(isCustomerAuthenticated);

  useEffect(() => {
    setIsAuthenticated(isCustomerAuthenticated());
  }, [src]);

  useEffect(() => {
    const iframe = iframeRef.current;
    let detachDocumentClick: () => void = () => undefined;

    if (!iframe) {
      return detachDocumentClick;
    }

    const attachDocumentClick = () => {
      detachDocumentClick();

      const frameWindow = iframe.contentWindow;
      const frameDocument = iframe.contentDocument;

      if (!frameWindow || !frameDocument) {
        return;
      }

      const frameUrl = frameWindow.location.href;
      const anchors = Array.from(frameDocument.querySelectorAll("a"));
      const existingStyle = frameDocument.querySelector(
        "style[data-chaodesi-shell-header]"
      );

      if (!existingStyle) {
        const style = frameDocument.createElement("style");
        style.setAttribute("data-chaodesi-shell-header", "true");
        style.textContent = templateFrameStyles;
        frameDocument.head.appendChild(style);
      }

      anchors.forEach((anchor) => {
        const route = resolveFrameRoute(anchor, frameUrl, logoTarget);

        if (route) {
          anchor.setAttribute("href", route);
        }
      });

      const handleClick = (event: MouseEvent) => {
        if (
          event.button !== 0 ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        ) {
          return;
        }

        const target = event.target;

        if (!(target instanceof Element)) {
          return;
        }

        const anchor = target.closest("a");

        if (!(anchor instanceof HTMLAnchorElement)) {
          return;
        }

        const route = resolveFrameRoute(anchor, frameUrl, logoTarget);

        if (!route) {
          return;
        }

        event.preventDefault();
        navigate(route);
      };

      frameDocument.addEventListener("click", handleClick, true);
      detachDocumentClick = () =>
        frameDocument.removeEventListener("click", handleClick, true);
    };

    iframe.addEventListener("load", attachDocumentClick);

    try {
      attachDocumentClick();
    } catch {
      detachDocumentClick = () => undefined;
    }

    return () => {
      iframe.removeEventListener("load", attachDocumentClick);
      detachDocumentClick();
    };
  }, [logoTarget, navigate, src]);

  return (
    <>
      {isAuthenticated ? <UserHomeHeader /> : <HomeHeader />}

      <div
        style={{
          width: "100%",
          height: "100vh",
          margin: 0,
          padding: 0,
          overflow: "hidden",
          background: "#fff",
        }}
      >
        <iframe
          ref={iframeRef}
          src={src}
          title={title}
          style={{
            width: "100%",
            height: "100%",
            border: "none",
            display: "block",
          }}
        />
      </div>
    </>
  );
}
